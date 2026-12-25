/**
 * Typed SVG Diagram & DAG Renderer (`Interactive Figure Stage` + `Task & Coverage Graph`).
 *
 * Implements:
 * - Orthogonal routing with filleted 5px Bezier elbows (`Q` corner arcs)
 * - Automatic wire-crossing bridge arcs (`A` semi-circular hops)
 * - Paper-haloed wire labels (`paint-order: stroke`) + runtime `getComputedTextLength()` sizing
 * - Multi-level surface containers (`.wb-el-1`..`.wb-el-4`), official brand icons, ISO 128 strokes
 * - Interactive Pan / Zoom / Fit toolbar & pointer drag
 * - Narrow-screen vertical recomposition (< 720px)
 * - Opt-in causal step playback (Prev / Play / Next, keyboard shortcuts, reduced-motion safe)
 */

import { formatAgentAttribution, runtimeIconId, statusClass, statusToTone } from "./state";
import type {
  EdgeStrokeClass,
  FigureContainer,
  FigureDiagramSpec,
  FigureEdge,
  FigureLegendItem,
  FigureNode,
  FigurePoint,
  FigureScenario,
  FigureStep,
  FigureStepStripItem,
  TaskGraphSpec,
} from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";
const FILLET_RADIUS = 5;
const BRIDGE_RADIUS = 5;

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number | undefined>
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined) {
        el.setAttribute(k, String(v));
      }
    }
  }
  return el;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

interface Anchor {
  x: number;
  y: number;
  side: "left" | "right" | "top" | "bottom";
}

function resolveSideNames(
  from: FigureNode,
  to: FigureNode,
  fromSide?: Anchor["side"],
  toSide?: Anchor["side"]
): { fromSide: Anchor["side"]; toSide: Anchor["side"] } {
  const fcx = from.x + from.w / 2;
  const fcy = from.y + from.h / 2;
  const tcx = to.x + to.w / 2;
  const tcy = to.y + to.h / 2;
  const dx = tcx - fcx;
  const dy = tcy - fcy;

  const resolvedFrom: Anchor["side"] =
    fromSide ??
    (Math.abs(dx) >= Math.abs(dy)
      ? dx >= 0
        ? "right"
        : "left"
      : dy >= 0
        ? "bottom"
        : "top");

  const resolvedTo: Anchor["side"] =
    toSide ??
    (Math.abs(dx) >= Math.abs(dy)
      ? dx >= 0
        ? "left"
        : "right"
      : dy >= 0
        ? "top"
        : "bottom");

  return { fromSide: resolvedFrom, toSide: resolvedTo };
}

function chooseSides(
  from: FigureNode,
  to: FigureNode,
  fromSide?: "left" | "right" | "top" | "bottom",
  toSide?: "left" | "right" | "top" | "bottom"
): { from: Anchor; to: Anchor } {
  const sides = resolveSideNames(from, to, fromSide, toSide);
  return {
    from: anchorPoint(from, sides.fromSide),
    to: anchorPoint(to, sides.toSide),
  };
}

function anchorPoint(node: FigureNode, side: Anchor["side"], offset = 0): Anchor {
  switch (side) {
    case "left":
      return { x: node.x, y: node.y + node.h / 2 + offset, side };
    case "right":
      return { x: node.x + node.w, y: node.y + node.h / 2 + offset, side };
    case "top":
      return { x: node.x + node.w / 2 + offset, y: node.y, side };
    case "bottom":
      return { x: node.x + node.w / 2 + offset, y: node.y + node.h, side };
  }
}

function simplifyCollinear(points: FigurePoint[]): FigurePoint[] {
  const deduped: FigurePoint[] = [];
  for (const pt of points) {
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.abs(prev.x - pt.x) > 0.5 || Math.abs(prev.y - pt.y) > 0.5) {
      deduped.push({ x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 });
    }
  }
  if (deduped.length <= 2) return deduped;

  const out: FigurePoint[] = [deduped[0]!];
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = out[out.length - 1]!;
    const b = deduped[i]!;
    const c = deduped[i + 1]!;
    const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
    const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
    if (!sameX && !sameY) {
      out.push(b);
    }
  }
  out.push(deduped[deduped.length - 1]!);
  return out;
}

export function computeOrthogonalPoints(
  from: FigureNode,
  to: FigureNode,
  edge: FigureEdge,
  fromOverride?: Anchor,
  toOverride?: Anchor
): FigurePoint[] {
  const defaultAnchors = chooseSides(from, to, edge.fromSide, edge.toSide);
  const a = fromOverride ?? defaultAnchors.from;
  const b = toOverride ?? defaultAnchors.to;
  if (edge.waypoints && edge.waypoints.length > 0) {
    const wp = edge.waypoints;
    const pts: FigurePoint[] = [{ x: a.x, y: a.y }];
    const isFromH = a.side === "left" || a.side === "right";
    const isToH = b.side === "left" || b.side === "right";
    const wp0 = wp[0]!;
    if (Math.abs(a.x - wp0.x) > 0.5 && Math.abs(a.y - wp0.y) > 0.5) {
      pts.push(isFromH ? { x: wp0.x, y: a.y } : { x: a.x, y: wp0.y });
    }
    for (const p of wp) {
      pts.push({ x: p.x, y: p.y });
    }
    const wpLast = wp[wp.length - 1]!;
    if (Math.abs(wpLast.x - b.x) > 0.5 && Math.abs(wpLast.y - b.y) > 0.5) {
      pts.push(isToH ? { x: wpLast.x, y: b.y } : { x: b.x, y: wpLast.y });
    }
    pts.push({ x: b.x, y: b.y });
    return simplifyCollinear(pts);
  }

  const pts: FigurePoint[] = [{ x: a.x, y: a.y }];
  const isFromH = a.side === "left" || a.side === "right";
  const isToH = b.side === "left" || b.side === "right";
  const stub = 18;

  if (isFromH && isToH) {
    const forward =
      (a.side === "right" && b.x > a.x + 12) || (a.side === "left" && b.x < a.x - 12);
    if (forward) {
      const midX = (a.x + b.x) / 2;
      pts.push({ x: midX, y: a.y }, { x: midX, y: b.y });
    } else {
      const outA = a.side === "right" ? a.x + stub : a.x - stub;
      const outB = b.side === "right" ? b.x + stub : b.x - stub;
      const midY = (a.y + b.y) / 2 + (Math.abs(a.y - b.y) < 20 ? -44 : 0);
      pts.push(
        { x: outA, y: a.y },
        { x: outA, y: midY },
        { x: outB, y: midY },
        { x: outB, y: b.y }
      );
    }
  } else if (!isFromH && !isToH) {
    const forward =
      (a.side === "bottom" && b.y > a.y + 12) || (a.side === "top" && b.y < a.y - 12);
    if (forward) {
      const midY = (a.y + b.y) / 2;
      pts.push({ x: a.x, y: midY }, { x: b.x, y: midY });
    } else {
      const outA = a.side === "bottom" ? a.y + stub : a.y - stub;
      const outB = b.side === "bottom" ? b.y + stub : b.y - stub;
      const midX = (a.x + b.x) / 2 + (Math.abs(a.x - b.x) < 20 ? 52 : 0);
      pts.push(
        { x: a.x, y: outA },
        { x: midX, y: outA },
        { x: midX, y: outB },
        { x: b.x, y: outB }
      );
    }
  } else if (isFromH && !isToH) {
    pts.push({ x: b.x, y: a.y });
  } else {
    pts.push({ x: a.x, y: b.y });
  }

  pts.push({ x: b.x, y: b.y });
  return simplifyCollinear(pts);
}

/**
 * Computes overlap-free orthogonal polylines for all edges in a diagram:
 * 1. Distributes exit/entry ports symmetrically whenever multiple edges share a `(nodeId, side)`.
 * 2. Staggers parallel auto-routed `midX`/`midY` corridors (±12px) whenever vertical or horizontal
 *    middle spans would otherwise overlap within 4px.
 */
export function computeAllEdgePolylines(
  edges: FigureEdge[],
  nodeMap: Map<string, FigureNode>
): FigurePoint[][] {
  interface PortSlot {
    edgeIdx: number;
    isFrom: boolean;
    otherCoord: number;
    dirRank: number;
  }

  const resolved: Array<{
    from: FigureNode;
    to: FigureNode;
    fromSide: Anchor["side"];
    toSide: Anchor["side"];
  } | null> = edges.map((e) => {
    const fn = nodeMap.get(e.from);
    const tn = nodeMap.get(e.to);
    if (!fn || !tn) return null;
    const sides = resolveSideNames(fn, tn, e.fromSide, e.toSide);
    return { from: fn, to: tn, fromSide: sides.fromSide, toSide: sides.toSide };
  });

  // Joint port allocation across BOTH outgoing & incoming endpoints per (nodeId, side)
  // so reciprocal A -> B and B -> A edges occupy distinct parallel slots and never superimpose.
  const portGroups = new Map<string, PortSlot[]>();

  resolved.forEach((info, idx) => {
    if (!info) return;
    const e = edges[idx]!;
    const fcx = info.from.x + info.from.w / 2;
    const fcy = info.from.y + info.from.h / 2;
    const tcx = info.to.x + info.to.w / 2;
    const tcy = info.to.y + info.to.h / 2;
    const fromH = info.fromSide === "left" || info.fromSide === "right";
    const toH = info.toSide === "left" || info.toSide === "right";
    // Canonical edge direction rank keeps reciprocal A->B (top/left rail) & B->A (bottom/right rail) parallel without crossing
    const dirRank =
      Math.abs(tcx - fcx) >= Math.abs(tcy - fcy)
        ? tcx >= fcx
          ? -1
          : 1
        : tcy >= fcy
          ? -1
          : 1;

    const outKey = `${e.from}:${info.fromSide}`;
    const outList = portGroups.get(outKey) ?? [];
    outList.push({
      edgeIdx: idx,
      isFrom: true,
      otherCoord: fromH ? tcy : tcx,
      dirRank,
    });
    portGroups.set(outKey, outList);

    const inKey = `${e.to}:${info.toSide}`;
    const inList = portGroups.get(inKey) ?? [];
    inList.push({
      edgeIdx: idx,
      isFrom: false,
      otherCoord: toH ? fcy : fcx,
      dirRank,
    });
    portGroups.set(inKey, inList);
  });

  const fromAnchors: Array<Anchor | undefined> = new Array(edges.length);
  const toAnchors: Array<Anchor | undefined> = new Array(edges.length);

  for (const slots of portGroups.values()) {
    slots.sort((a, b) => {
      if (Math.abs(a.otherCoord - b.otherCoord) > 0.5) return a.otherCoord - b.otherCoord;
      if (a.dirRank !== b.dirRank) return a.dirRank - b.dirRank;
      if (a.isFrom !== b.isFrom) return a.isFrom ? -1 : 1;
      return a.edgeIdx - b.edgeIdx;
    });
    const count = slots.length;
    slots.forEach((slot, rank) => {
      const info = resolved[slot.edgeIdx];
      if (!info) return;
      const node = slot.isFrom ? info.from : info.to;
      const side = slot.isFrom ? info.fromSide : info.toSide;
      let offset = 0;
      if (count > 1) {
        const sideLen = side === "left" || side === "right" ? node.h : node.w;
        const usable = Math.max(12, sideLen - 28);
        const step = Math.min(18, usable / (count - 1));
        offset = Math.round((rank - (count - 1) / 2) * step * 10) / 10;
      }
      const pt = anchorPoint(node, side, offset);
      if (slot.isFrom) {
        fromAnchors[slot.edgeIdx] = pt;
      } else {
        toAnchors[slot.edgeIdx] = pt;
      }
    });
  }

  const placedVCorridors: Array<{ x: number; yMin: number; yMax: number }> = [];
  const placedHCorridors: Array<{ y: number; xMin: number; xMax: number }> = [];
  const CORRIDOR_STEP = 12;

  return edges.map((edge, idx) => {
    const info = resolved[idx];
    if (!info) return [];
    const pts = computeOrthogonalPoints(
      info.from,
      info.to,
      edge,
      fromAnchors[idx],
      toAnchors[idx]
    );
    if (edge.waypoints && edge.waypoints.length > 0) {
      return pts;
    }

    // Stagger parallel auto-routed mid-corridors so orthogonal wires never overlap
    if (pts.length === 4) {
      const p0 = pts[0]!;
      const p1 = pts[1]!;
      const p2 = pts[2]!;
      const p3 = pts[3]!;
      const isMidVertical =
        Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p1.y - p2.y) > 2;
      const isMidHorizontal =
        Math.abs(p1.y - p2.y) < 0.5 && Math.abs(p1.x - p2.x) > 2;

      if (isMidVertical) {
        const yMin = Math.min(p1.y, p2.y);
        const yMax = Math.max(p1.y, p2.y);
        const minBound = Math.min(p0.x, p3.x) + 10;
        const maxBound = Math.max(p0.x, p3.x) - 10;
        const overlapsV = (cx: number): boolean =>
          placedVCorridors.some(
            (c) =>
              Math.abs(c.x - cx) <= 4 &&
              Math.min(yMax, c.yMax) > Math.max(yMin, c.yMin) + 2
          );
        let chosenX = p1.x;
        if (overlapsV(chosenX)) {
          for (let k = 1; k <= 8; k++) {
            const delta = Math.ceil(k / 2) * CORRIDOR_STEP * (k % 2 === 1 ? 1 : -1);
            const cand = Math.round((p1.x + delta) * 10) / 10;
            if (maxBound > minBound && (cand < minBound || cand > maxBound)) continue;
            if (!overlapsV(cand)) {
              chosenX = cand;
              break;
            }
          }
        }
        placedVCorridors.push({ x: chosenX, yMin, yMax });
        if (chosenX !== p1.x) {
          return simplifyCollinear([
            p0,
            { x: chosenX, y: p1.y },
            { x: chosenX, y: p2.y },
            p3,
          ]);
        }
      } else if (isMidHorizontal) {
        const xMin = Math.min(p1.x, p2.x);
        const xMax = Math.max(p1.x, p2.x);
        const minBound = Math.min(p0.y, p3.y) + 10;
        const maxBound = Math.max(p0.y, p3.y) - 10;
        const overlapsH = (cy: number): boolean =>
          placedHCorridors.some(
            (c) =>
              Math.abs(c.y - cy) <= 4 &&
              Math.min(xMax, c.xMax) > Math.max(xMin, c.xMin) + 2
          );
        let chosenY = p1.y;
        if (overlapsH(chosenY)) {
          for (let k = 1; k <= 8; k++) {
            const delta = Math.ceil(k / 2) * CORRIDOR_STEP * (k % 2 === 1 ? 1 : -1);
            const cand = Math.round((p1.y + delta) * 10) / 10;
            if (maxBound > minBound && (cand < minBound || cand > maxBound)) continue;
            if (!overlapsH(cand)) {
              chosenY = cand;
              break;
            }
          }
        }
        placedHCorridors.push({ y: chosenY, xMin, xMax });
        if (chosenY !== p1.y) {
          return simplifyCollinear([
            p0,
            { x: p1.x, y: chosenY },
            { x: p2.x, y: chosenY },
            p3,
          ]);
        }
      }
    }

    return pts;
  });
}

interface VerticalSegment {
  edgeIndex: number;
  x: number;
  yMin: number;
  yMax: number;
}

function collectVerticalSegments(polylines: FigurePoint[][]): VerticalSegment[] {
  const segs: VerticalSegment[] = [];
  polylines.forEach((pts, edgeIndex) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i]!;
      const p2 = pts[i + 1]!;
      if (Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p1.y - p2.y) > 4) {
        segs.push({
          edgeIndex,
          x: p1.x,
          yMin: Math.min(p1.y, p2.y),
          yMax: Math.max(p1.y, p2.y),
        });
      }
    }
  });
  return segs;
}

/**
 * Converts an orthogonal polyline into an SVG path with 5px quadratic Bezier
 * corner fillets and semi-circular wire-crossing bridges on horizontal spans.
 */
export function buildFilletedOrthogonalPath(
  pts: FigurePoint[],
  edgeIndex: number,
  verticalSegments: VerticalSegment[],
  filletRadius = FILLET_RADIUS
): string {
  if (pts.length < 2) return "";
  const first = pts[0]!;
  const commands: string[] = [`M ${first.x} ${first.y}`];

  const emitSegmentWithBridges = (from: FigurePoint, to: FigurePoint): void => {
    const isHorizontal = Math.abs(from.y - to.y) < 0.5 && Math.abs(from.x - to.x) > BRIDGE_RADIUS * 3;
    if (!isHorizontal) {
      commands.push(`L ${to.x} ${to.y}`);
      return;
    }

    const dir = to.x > from.x ? 1 : -1;
    const xMin = Math.min(from.x, to.x) + BRIDGE_RADIUS + 4;
    const xMax = Math.max(from.x, to.x) - BRIDGE_RADIUS - 4;
    const y = from.y;

    const crossings = verticalSegments
      .filter(
        (v) =>
          v.edgeIndex !== edgeIndex &&
          v.x > xMin &&
          v.x < xMax &&
          y > v.yMin + 4 &&
          y < v.yMax - 4
      )
      .map((v) => v.x)
      .sort((a, b) => (dir > 0 ? a - b : b - a));

    if (crossings.length === 0) {
      commands.push(`L ${to.x} ${to.y}`);
      return;
    }

    let cursorX = from.x;
    for (const cx of crossings) {
      const preX = cx - dir * BRIDGE_RADIUS;
      const postX = cx + dir * BRIDGE_RADIUS;
      if ((dir > 0 && preX <= cursorX + 1) || (dir < 0 && preX >= cursorX - 1)) {
        continue;
      }
      commands.push(`L ${preX} ${y}`);
      // Sweep upward (negative Y arc) over crossed vertical wire
      const sweep = dir > 0 ? 1 : 0;
      commands.push(`A ${BRIDGE_RADIUS} ${BRIDGE_RADIUS} 0 0 ${sweep} ${postX} ${y}`);
      cursorX = postX;
    }
    commands.push(`L ${to.x} ${to.y}`);
  };

  let curStart: FigurePoint = first;
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1]!;
    const curr = pts[i]!;
    const next = pts[i + 1]!;

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1 || len2 < 1) {
      emitSegmentWithBridges(curStart, curr);
      curStart = curr;
      continue;
    }

    const r = Math.min(filletRadius, len1 / 2, len2 / 2);
    const entry: FigurePoint = {
      x: curr.x - (v1x / len1) * r,
      y: curr.y - (v1y / len1) * r,
    };
    const exit: FigurePoint = {
      x: curr.x + (v2x / len2) * r,
      y: curr.y + (v2y / len2) * r,
    };

    emitSegmentWithBridges(curStart, entry);
    commands.push(`Q ${curr.x} ${curr.y} ${exit.x} ${exit.y}`);
    curStart = exit;
  }

  const last = pts[pts.length - 1]!;
  emitSegmentWithBridges(curStart, last);
  return commands.join(" ");
}

function labelAnchorForPolyline(pts: FigurePoint[]): FigurePoint {
  if (pts.length < 2) return pts[0] ?? { x: 0, y: 0 };
  let bestLen = -1;
  let bestMid: FigurePoint = {
    x: (pts[0]!.x + pts[1]!.x) / 2,
    y: (pts[0]!.y + pts[1]!.y) / 2,
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > bestLen) {
      bestLen = len;
      bestMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  }
  return bestMid;
}

/**
 * Recompose a horizontal diagram into a crisp vertical sequence for narrow screens (< 720px).
 */
function recomposeDiagramVertical(spec: FigureDiagramSpec): FigureDiagramSpec {
  const ordered = [...spec.nodes].sort((a, b) => {
    const sa = a.stageIndex ?? Math.round(a.x / 60);
    const sb = b.stageIndex ?? Math.round(b.x / 60);
    if (sa !== sb) return sa - sb;
    if (a.y !== b.y) return a.y - b.y;
    return a.x - b.x;
  });

  const padX = 24;
  const padY = 20;
  const cardW = 312;
  const gapY = 44;
  let y = padY;

  const nodes: FigureNode[] = ordered.map((n) => {
    const h = Math.max(70, Math.min(n.h, 96));
    const placed: FigureNode = { ...n, x: padX, y, w: cardW, h };
    y += h + gapY;
    return placed;
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const rowIndexById = new Map(nodes.map((n, idx) => [n.id, idx]));
  const nodeRight = padX + cardW;
  let bypassLaneIdx = 0;
  let maxBypassLabelHalf = 36;

  const edges: FigureEdge[] = spec.edges.map((e) => {
    const fromNode = nodeMap.get(e.from);
    const toNode = nodeMap.get(e.to);
    const fromRow = rowIndexById.get(e.from);
    const toRow = rowIndexById.get(e.to);
    if (fromNode && toNode && fromRow !== undefined && toRow !== undefined) {
      // Keep adjacent downward edges centered down the spine; route every non-adjacent
      // or upward edge into its own dedicated right-gutter bypass lane so wires & labels never stack.
      if (toRow === fromRow + 1) {
        return {
          ...e,
          waypoints: undefined,
          fromSide: "bottom",
          toSide: "top",
        };
      }
      const laneX = nodeRight + 28 + bypassLaneIdx * 28;
      bypassLaneIdx += 1;
      if (e.label) {
        const half = Math.max(24, (e.label.length * 6.5 + 16) / 2);
        if (half > maxBypassLabelHalf) maxBypassLabelHalf = half;
      }
      const midY = Math.round(((fromNode.y + fromNode.h / 2) + (toNode.y + toNode.h / 2)) / 2);
      return {
        ...e,
        fromSide: "right",
        toSide: "right",
        waypoints: [{ x: laneX, y: midY }],
      };
    }
    return { ...e, waypoints: undefined };
  });

  const rightmostLaneX = bypassLaneIdx > 0 ? nodeRight + 28 + (bypassLaneIdx - 1) * 28 : nodeRight;
  const totalWidth =
    bypassLaneIdx > 0
      ? Math.max(cardW + padX * 2 + 24, Math.ceil(rightmostLaneX + maxBypassLabelHalf + 18))
      : cardW + padX * 2 + 24;

  return {
    ...spec,
    width: totalWidth,
    height: Math.max(240, y + padY - gapY + 16),
    containers: [],
    nodes,
    edges,
  };
}

export interface FigureStageCallbacks {
  onSelectTarget: (targetId: string) => void;
  selectedTargetId?: string | null;
  hideTitle?: boolean;
}

export interface FigureStageHandle {
  element: HTMLElement;
  setSelectedTarget: (targetId: string | null) => void;
  destroy: () => void;
}

export function createInteractiveFigureStage(
  spec: FigureDiagramSpec,
  callbacks: FigureStageCallbacks
): FigureStageHandle {
  const root = document.createElement("div");
  root.className = spec.chartKind
    ? `wb-figure-stage wb-chart-${spec.chartKind}`
    : "wb-figure-stage";
  root.setAttribute("tabindex", "0");
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", spec.title);
  if (spec.chartKind) {
    root.setAttribute("data-chart-kind", spec.chartKind);
  }
  if (spec.targetId) {
    root.setAttribute("data-wb-target", spec.targetId);
  }
  const hasStaleNode = spec.nodes.some((n) => n.status === "stale-needs-rerun");
  if (hasStaleNode || spec.title.toLowerCase().includes("stale-needs-rerun")) {
    root.setAttribute("data-wb-stale", "true");
  }

  let selectedTargetId: string | null = callbacks.selectedTargetId ?? null;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let isVertical = false;
  let activeScenarioIndex = 0;
  let activeStepIndex = -1; // Opt-in only: never autoplays!
  let playTimer: number | null = null;
  let packetRaf: number | null = null;

  const scenarios: FigureScenario[] = spec.scenarios ?? [];
  const getActiveSteps = (): FigureStep[] => {
    if (scenarios.length > 0) {
      return scenarios[activeScenarioIndex]?.steps ?? [];
    }
    return spec.steps ?? [];
  };
  const getActiveStepStrip = (): FigureStepStripItem[] => {
    if (scenarios.length > 0) {
      return scenarios[activeScenarioIndex]?.stepStrip ?? [];
    }
    return spec.stepStrip ?? [];
  };
  const hasAnySteps =
    scenarios.some((sc) => sc.steps.length > 0) || (spec.steps?.length ?? 0) > 0;
  const hasOpsConsole =
    scenarios.length > 0 || (spec.stepStrip?.length ?? 0) > 0;

  // Toolbar: Title + Pan/Zoom/Fit + Layout indicator
  const toolbar = document.createElement("div");
  toolbar.className = "wb-figure-toolbar";

  const titleWrap = document.createElement("div");
  titleWrap.className = "wb-figure-title-wrap";
  if (!callbacks.hideTitle) {
    const titleEl = document.createElement("span");
    titleEl.className = "wb-figure-title";
    titleEl.textContent = spec.title;
    titleWrap.appendChild(titleEl);
  }

  const layoutBadge = document.createElement("span");
  layoutBadge.className = "wb-badge wb-status-neutral";
  layoutBadge.textContent = "Wide";
  titleWrap.appendChild(layoutBadge);

  const controls = document.createElement("div");
  controls.className = "wb-figure-controls";

  const zoomReadout = document.createElement("span");
  zoomReadout.className = "wb-figure-zoom-readout wb-tabular";
  zoomReadout.textContent = "100%";

  const mkBtn = (label: string, title: string, onClick: () => void): HTMLButtonElement => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "wb-btn wb-btn-ghost";
    btn.textContent = label;
    btn.title = title;
    btn.setAttribute("aria-label", title);
    btn.addEventListener("click", onClick);
    return btn;
  };

  controls.appendChild(
    mkBtn("−", "Zoom out", () => {
      zoom = Math.max(0.5, Math.round((zoom - 0.15) * 100) / 100);
      applyViewportTransform();
    })
  );
  controls.appendChild(zoomReadout);
  controls.appendChild(
    mkBtn("+", "Zoom in", () => {
      zoom = Math.min(2.4, Math.round((zoom + 0.15) * 100) / 100);
      applyViewportTransform();
    })
  );
  controls.appendChild(
    mkBtn("Fit", "Reset zoom and pan", () => {
      zoom = 1;
      panX = 0;
      panY = 0;
      applyViewportTransform();
    })
  );

  toolbar.appendChild(titleWrap);
  toolbar.appendChild(controls);
  root.appendChild(toolbar);

  // Operations Console: Scenario tabs + horizontal numbered step strip above SVG
  let opsConsoleEl: HTMLElement | null = null;
  let tabButtons: HTMLButtonElement[] = [];
  let stepStripContainer: HTMLElement | null = null;
  let stepStripCardEls: Array<{ el: HTMLElement; stepIdx: number }> = [];

  if (hasOpsConsole) {
    opsConsoleEl = document.createElement("div");
    opsConsoleEl.className = "wb-ops-console";
    if (scenarios.length > 0) {
      const tabBar = document.createElement("div");
      tabBar.className = "wb-scenario-tabs";
      tabBar.setAttribute("role", "tablist");
      tabBar.setAttribute("aria-label", `${spec.title} scenarios`);
      scenarios.forEach((sc, idx) => {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = `wb-scenario-tab${idx === 0 ? " is-active" : ""}`;
        tab.textContent = sc.label;
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-selected", String(idx === 0));
        tab.setAttribute("aria-pressed", String(idx === 0));
        tab.setAttribute("data-scenario-id", sc.id);
        tab.addEventListener("click", () => {
          if (activeScenarioIndex === idx) return;
          stopPlayback();
          activeScenarioIndex = idx;
          activeStepIndex = -1;
          syncTabs();
          renderStepStrip();
          applyStepVisual();
        });
        tabButtons.push(tab);
        tabBar.appendChild(tab);
      });
      opsConsoleEl.appendChild(tabBar);
    }
    stepStripContainer = document.createElement("div");
    stepStripContainer.className = "wb-step-strip";
    opsConsoleEl.appendChild(stepStripContainer);
    root.appendChild(opsConsoleEl);
  }

  const syncTabs = (): void => {
    tabButtons.forEach((btn, idx) => {
      const on = idx === activeScenarioIndex;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", String(on));
      btn.setAttribute("aria-pressed", String(on));
    });
  };

  const renderStepStrip = (): void => {
    if (!stepStripContainer) return;
    stepStripContainer.innerHTML = "";
    stepStripCardEls = [];
    const strip = getActiveStepStrip();
    stepStripContainer.hidden = strip.length === 0;
    if (strip.length === 0) return;

    const currentSteps = getActiveSteps();
    strip.forEach((item, idx) => {
      if (idx > 0) {
        const sep = document.createElement("span");
        sep.className = "wb-step-arrow";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "→";
        stepStripContainer!.appendChild(sep);
      }

      const box = document.createElement("div");
      box.className = "wb-step-box";

      const targetStepIdx = item.stepIndex ?? idx;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "wb-step-card";
      card.setAttribute("data-step-num", item.num);
      if (item.targetId) {
        card.setAttribute("data-wb-target", item.targetId);
      }

      const numSpan = document.createElement("span");
      numSpan.className = "wb-step-num wb-tabular";
      numSpan.textContent = item.num;

      const titleSpan = document.createElement("span");
      titleSpan.className = "wb-step-title";
      titleSpan.textContent = item.title;

      card.append(numSpan, titleSpan);
      card.addEventListener("click", () => {
        stopPlayback();
        if (currentSteps.length > 0 && targetStepIdx >= 0 && targetStepIdx < currentSteps.length) {
          stepTo(targetStepIdx);
        } else if (item.targetId) {
          callbacks.onSelectTarget(item.targetId);
        }
      });
      box.appendChild(card);
      stepStripCardEls.push({ el: card, stepIdx: targetStepIdx });

      if (item.guard) {
        const guard = document.createElement("div");
        guard.className = "wb-step-guard";
        guard.textContent = `◇ ${item.guard}`;
        box.appendChild(guard);
      }

      if (item.branchLabel) {
        const branch = document.createElement("div");
        branch.className = "wb-step-branch";
        branch.textContent = item.branchLabel;
        box.appendChild(branch);
      }

      stepStripContainer!.appendChild(box);
    });
  };

  // Canvas container
  const canvasWrap = document.createElement("div");
  canvasWrap.className = "wb-figure-canvas";
  root.appendChild(canvasWrap);

  let currentSvg: SVGSVGElement | null = null;
  let viewportGroup: SVGGElement | null = null;
  let edgePathMap = new Map<string, SVGPathElement>();
  let nodeElMap = new Map<string, SVGGElement>();
  let packetEl: SVGCircleElement | null = null;
  let activeSpec: FigureDiagramSpec = spec;

  const applyViewportTransform = (): void => {
    if (viewportGroup) {
      viewportGroup.setAttribute("transform", `translate(${panX} ${panY}) scale(${zoom})`);
    }
    zoomReadout.textContent = `${Math.round(zoom * 100)}%`;
  };

  const renderSvg = (narrow: boolean): void => {
    isVertical = narrow;
    layoutBadge.textContent = narrow ? "Vertical" : "Wide";
    activeSpec = narrow ? recomposeDiagramVertical(spec) : spec;
    canvasWrap.innerHTML = "";
    edgePathMap = new Map();
    nodeElMap = new Map();

    const w = activeSpec.width;
    const h = activeSpec.height;
    const markerId = `wb-arrow-${spec.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const activeMarkerId = `${markerId}-active`;

    const svg = svgEl("svg", {
      viewBox: activeSpec.viewBox && !narrow ? activeSpec.viewBox : `0 0 ${w} ${h}`,
      width: "100%",
      role: "img",
      "aria-label": spec.title,
      class: spec.chartKind ? `wb-diagram-svg wb-chart-${spec.chartKind}` : "wb-diagram-svg",
      "data-chart-kind": spec.chartKind,
    });

    // Defs for crisp geometric arrowheads
    const defs = svgEl("defs");
    const addMarker = (id: string, cls: string): void => {
      const m = svgEl("marker", {
        id,
        viewBox: "0 0 10 8",
        refX: 8.5,
        refY: 4,
        markerWidth: 7,
        markerHeight: 6,
        orient: "auto-start-reverse",
      });
      m.appendChild(svgEl("path", { d: "M 0 0.8 L 9 4 L 0 7.2 z", class: cls }));
      defs.appendChild(m);
    };
    addMarker(markerId, "wb-arrow-head");
    addMarker(activeMarkerId, "wb-arrow-head-active");
    svg.appendChild(defs);

    const vp = svgEl("g", { class: "wb-diagram-viewport" });
    viewportGroup = vp;
    svg.appendChild(vp);

    const nodeLabelsToRefine: Array<{
      text: SVGTextContentElement;
      maxW: number;
      fullText: string;
    }> = [];

    // 1. Multi-level surface containers (.wb-el-1..4 on <rect> ONLY so <text> never inherits rect stroke)
    const containersLayer = svgEl("g", { class: "wb-layer-containers" });
    for (const c of activeSpec.containers ?? []) {
      const cg = svgEl("g", {
        class: "wb-container",
        "data-wb-target": c.targetId,
      });
      cg.appendChild(
        svgEl("rect", {
          x: c.x,
          y: c.y,
          width: c.w,
          height: c.h,
          rx: c.level === 1 ? 3 : 2,
          class: `wb-container-rect wb-el-${c.level}${c.dashed === true ? " is-dashed" : ""}`,
        })
      );
      const badgeReserve = c.badge ? Math.max(36, c.badge.length * 6.5 + 14) : 0;
      const maxContainerLabelW = Math.max(40, c.w - 28 - badgeReserve);
      const maxChars = Math.max(8, Math.floor(maxContainerLabelW / 7.0));
      const boundedLabel =
        c.label.length > maxChars ? `${c.label.slice(0, Math.max(4, maxChars - 1))}…` : c.label;
      const label = svgEl("text", {
        x: c.x + 14,
        y: c.y + 20,
        class: "wb-container-label",
      });
      label.textContent = boundedLabel;
      if (boundedLabel !== c.label) {
        const titleEl = svgEl("title");
        titleEl.textContent = c.label;
        cg.appendChild(titleEl);
      }
      cg.appendChild(label);
      nodeLabelsToRefine.push({ text: label, maxW: maxContainerLabelW, fullText: boundedLabel });
      if (c.badge) {
        const badge = svgEl("text", {
          x: c.x + c.w - 14,
          y: c.y + 20,
          "text-anchor": "end",
          class: "wb-container-badge",
        });
        badge.textContent = c.badge;
        cg.appendChild(badge);
      }
      if (c.targetId) {
        cg.style.cursor = "pointer";
        cg.addEventListener("click", (ev) => {
          ev.stopPropagation();
          callbacks.onSelectTarget(c.targetId!);
        });
      }
      containersLayer.appendChild(cg);
    }
    vp.appendChild(containersLayer);

    // 2. Overlap-free orthogonal edges with port-offset distribution, corridor staggering & bridges
    const nodeMap = new Map<string, FigureNode>(activeSpec.nodes.map((n) => [n.id, n]));
    const polylines: FigurePoint[][] = computeAllEdgePolylines(activeSpec.edges, nodeMap);
    const verticalSegments = collectVerticalSegments(polylines);

    const edgesLayer = svgEl("g", { class: "wb-layer-edges" });
    const labelsLayer = svgEl("g", { class: "wb-layer-edge-labels" });
    const labelNodesToMeasure: Array<{
      text: SVGTextElement;
      bg: SVGRectElement;
      anchor: FigurePoint;
    }> = [];

    const isLiveNodeStatus = (status?: string): boolean => {
      const s = (status ?? "").trim().toLowerCase();
      return s === "in-progress" || s === "in progress" || s === "active" || s === "wait" || s === "open";
    };
    const nodeStatusById = new Map<string, string | undefined>(
      activeSpec.nodes.map((n) => [n.id, n.status])
    );
    const incidentEdgeIds = new Map<string, string[]>();
    const placedLabels: Array<{ x: number; y: number; w: number; h: number }> = [];

    interface EdgeSegBox {
      edgeIdx: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }
    const allEdgeSegments: EdgeSegBox[] = [];
    polylines.forEach((pts, ei) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = pts[i]!;
        const p2 = pts[i + 1]!;
        allEdgeSegments.push({ edgeIdx: ei, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
      }
    });
    const maxNodeRight = activeSpec.nodes.reduce((acc, n) => Math.max(acc, n.x + n.w), 0);
    const maxGeomRight = Math.max(maxNodeRight, ...allEdgeSegments.map((s) => Math.max(s.x1, s.x2)));
    let effectiveW = w;

    const labelCollides = (
      cx: number,
      cy: number,
      lw: number,
      lh: number,
      ownEdgeIdx: number,
      checkNodes: boolean
    ): boolean => {
      const lx1 = cx - lw / 2;
      const lx2 = cx + lw / 2;
      const ly1 = cy - lh / 2;
      const ly2 = cy + lh / 2;

      // 1. Check against previously placed wire labels
      if (
        placedLabels.some(
          (b) => Math.abs(cx - b.x) < (lw + b.w) / 2 + 4 && Math.abs(cy - b.y) < (lh + b.h) / 2 + 2
        )
      ) {
        return true;
      }

      // 2. Check against all diagram node bounding boxes
      if (
        checkNodes &&
        activeSpec.nodes.some(
          (n) => lx1 < n.x + n.w + 3 && lx2 > n.x - 3 && ly1 < n.y + n.h + 3 && ly2 > n.y - 3
        )
      ) {
        return true;
      }

      // 3. Check against ALL OTHER edges' vertical & horizontal wire segments (4px clearance)
      const pad = 4;
      for (const seg of allEdgeSegments) {
        if (seg.edgeIdx === ownEdgeIdx) continue;
        if (Math.abs(seg.y1 - seg.y2) < 0.5) {
          const minX = Math.min(seg.x1, seg.x2);
          const maxX = Math.max(seg.x1, seg.x2);
          if (seg.y1 >= ly1 - pad && seg.y1 <= ly2 + pad && maxX >= lx1 - pad && minX <= lx2 + pad) {
            return true;
          }
        } else if (Math.abs(seg.x1 - seg.x2) < 0.5) {
          const minY = Math.min(seg.y1, seg.y2);
          const maxY = Math.max(seg.y1, seg.y2);
          if (seg.x1 >= lx1 - pad && seg.x1 <= lx2 + pad && maxY >= ly1 - pad && minY <= ly2 + pad) {
            return true;
          }
        }
      }
      return false;
    };

    activeSpec.edges.forEach((edge, idx) => {
      const fromList = incidentEdgeIds.get(edge.from) ?? [];
      fromList.push(edge.id);
      incidentEdgeIds.set(edge.from, fromList);
      if (edge.to !== edge.from) {
        const toList = incidentEdgeIds.get(edge.to) ?? [];
        toList.push(edge.id);
        incidentEdgeIds.set(edge.to, toList);
      }

      const pts = polylines[idx] ?? [];
      if (pts.length < 2) return;
      const d = buildFilletedOrthogonalPath(pts, idx, verticalSegments, FILLET_RADIUS);
      const strokeCls: EdgeStrokeClass = edge.strokeClass ?? "wb-edge-data";
      const fromLive = isLiveNodeStatus(nodeStatusById.get(edge.from));
      const toLive = isLiveNodeStatus(nodeStatusById.get(edge.to));
      const isLiveFlow = fromLive || toLive;

      const path = svgEl("path", {
        d,
        fill: "none",
        class: `wb-edge-path ${strokeCls}${edge.dashed ? " is-dashed" : ""}${isLiveFlow ? " is-live-flow" : ""}`,
        "marker-end": `url(#${markerId})`,
        "marker-start": edge.bidirectional ? `url(#${markerId})` : undefined,
        "data-edge-id": edge.id,
        "data-wb-target": edge.targetId,
      });
      edgesLayer.appendChild(path);
      edgePathMap.set(edge.id, path);

      if (edge.label) {
        const baseAnchor = labelAnchorForPolyline(pts);
        const estW = Math.max(36, edge.label.length * 6.5 + 14);
        const estH = 22;

        const candidates: FigurePoint[] = [];
        const pushCand = (cx: number, cy: number): void => {
          candidates.push({
            x: Math.round(Math.max(estW / 2 + 6, cx) * 10) / 10,
            y: Math.round(Math.max(16, Math.min(h - 16, cy)) * 10) / 10,
          });
        };

        // 1) Primary anchor on longest segment
        pushCand(Math.min(w - estW / 2 - 6, baseAnchor.x), baseAnchor.y);

        // 2) Points along every segment of this edge's own polyline (horizontal legs + fractional vertical offsets)
        for (let i = 0; i < pts.length - 1; i++) {
          const p1 = pts[i]!;
          const p2 = pts[i + 1]!;
          const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          if (segLen < 24) continue;
          for (const t of [0.5, 0.3, 0.7, 0.2, 0.8, 0.12, 0.88]) {
            pushCand(p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t);
          }
        }

        // 3) Vertical stagger along primary lane X (clears flanking vertical segments above/below their spans)
        for (let k = 1; k <= 14; k++) {
          const delta = Math.ceil(k / 2) * 26 * (k % 2 === 1 ? 1 : -1);
          pushCand(Math.min(w - estW / 2 - 6, baseAnchor.x), baseAnchor.y + delta);
        }

        // 4) Clean outer right-gutter callout strictly past every bypass wire (guaranteed zero wire/node overlap)
        const outerX = maxGeomRight + estW / 2 + 12;
        pushCand(outerX, baseAnchor.y);
        for (let k = 1; k <= 16; k++) {
          const delta = Math.ceil(k / 2) * 26 * (k % 2 === 1 ? 1 : -1);
          pushCand(outerX, baseAnchor.y + delta);
        }

        let chosen = candidates[0]!;
        let found = false;
        for (const cand of candidates) {
          if (!labelCollides(cand.x, cand.y, estW, estH, idx, true)) {
            chosen = cand;
            found = true;
            break;
          }
        }
        if (!found) {
          // Relax node-clearance only if diagram is completely saturated; still forbid label & unrelated-wire overlap
          for (const cand of candidates) {
            if (!labelCollides(cand.x, cand.y, estW, estH, idx, false)) {
              chosen = cand;
              break;
            }
          }
        }

        const anchor = chosen;
        placedLabels.push({ x: anchor.x, y: anchor.y, w: estW, h: estH });
        if (anchor.x + estW / 2 + 12 > effectiveW) {
          effectiveW = Math.ceil(anchor.x + estW / 2 + 12);
        }

        const lg = svgEl("g", { class: "wb-wire-label-group", "data-label-edge-id": edge.id });
        const bg = svgEl("rect", {
          x: anchor.x - estW / 2,
          y: anchor.y - 11,
          width: estW,
          height: 22,
          rx: 2,
          class: "wb-wire-label-bg",
        });
        const txt = svgEl("text", {
          x: anchor.x,
          y: anchor.y + 3.5,
          "text-anchor": "middle",
          class: "wb-wire-label",
        });
        txt.textContent = edge.label;
        lg.appendChild(bg);
        lg.appendChild(txt);
        labelsLayer.appendChild(lg);
        labelNodesToMeasure.push({ text: txt, bg, anchor });
      }
    });

    if (effectiveW > w) {
      svg.setAttribute("viewBox", `0 0 ${effectiveW} ${h}`);
      svg.setAttribute("width", String(effectiveW));
    }

    vp.appendChild(edgesLayer);

    // 3. Nodes with official icons, chips, and status tones
    const nodesLayer = svgEl("g", { class: "wb-layer-nodes" });

    const wrapTitleTwoLines = (text: string, maxChars: number): string[] => {
      const clean = text.trim();
      if (clean.length <= maxChars) return [clean];
      let splitAt = clean.lastIndexOf(" ", maxChars);
      if (splitAt < Math.floor(maxChars * 0.4)) {
        splitAt = maxChars;
      }
      const line1 = clean.slice(0, splitAt).trim();
      const line2 = clean.slice(splitAt).trim();
      return line2 ? [line1, line2] : [line1];
    };

    const nodeStatusSemanticClasses = (status?: string): string => {
      const s = (status ?? "").trim().toLowerCase();
      if (!s) return "";
      if (s === "in-progress" || s === "in progress" || s === "active" || s === "wait" || s === "open") {
        return "is-status-active is-status-wait";
      }
      if (
        s === "done" ||
        s === "complete" ||
        s === "passed" ||
        s === "ready" ||
        s === "locked" ||
        s === "accepted" ||
        s === "accept" ||
        s === "resolved" ||
        s === "fixed"
      ) {
        return "is-status-done is-status-ok";
      }
      if (s === "queued" || s === "planned") {
        return "is-status-queued";
      }
      if (s === "not run" || s === "not-run" || s === "skipped" || s === "deferred") {
        return "is-status-not-run";
      }
      if (
        s === "blocked" ||
        s === "blocker" ||
        s === "fail" ||
        s === "failed" ||
        s === "rejected" ||
        s === "reject" ||
        s === "stale-needs-rerun"
      ) {
        return "is-status-blocked is-status-stop";
      }
      return "";
    };

    for (const node of activeSpec.nodes) {
      const level = node.level ?? 2;
      const isStaleNode = node.status === "stale-needs-rerun";
      const nodeTone = statusToTone(node.status);
      const statusLower = (node.status ?? "").trim().toLowerCase();
      const semanticStatusCls = nodeStatusSemanticClasses(node.status);
      const isDashedNode =
        node.dashed === true ||
        statusLower === "queued" ||
        statusLower === "planned" ||
        statusLower === "not run" ||
        statusLower === "not-run";
      const g = svgEl("g", {
        class: `wb-diagram-node wb-node ${statusClass(node.status)}${semanticStatusCls ? ` ${semanticStatusCls}` : ""}${isStaleNode ? " is-stale" : ""}`,
        "data-node-id": node.id,
        "data-wb-target": node.targetId,
        "data-wb-stale": isStaleNode ? "true" : undefined,
        tabindex: node.targetId ? 0 : undefined,
        role: node.targetId ? "button" : undefined,
        "aria-label":
          node.targetId || isStaleNode
            ? `${node.label}${node.sublabel ? ` — ${node.sublabel}` : ""}`
            : undefined,
      });

      const hasNodeStatus = Boolean(node.status && node.status.trim());
      const nodeIsLive = isLiveNodeStatus(node.status);
      g.appendChild(
        svgEl("rect", {
          x: node.x,
          y: node.y,
          width: node.w,
          height: node.h,
          rx: 2,
          class: `wb-node-rect wb-el-${level}${hasNodeStatus ? ` wb-status-${nodeTone}` : ""}${isDashedNode ? " is-dashed" : ""}${node.kind ? ` wb-node-${node.kind}` : ""}`,
        })
      );

      if (nodeIsLive) {
        const px = node.x + node.w - 10;
        const py = node.y + 10;
        g.appendChild(
          svgEl("circle", {
            cx: px,
            cy: py,
            r: 3,
            class: "wb-live-pulse-ring is-status-active wb-status-wait",
            "aria-hidden": "true",
          })
        );
        g.appendChild(
          svgEl("circle", {
            cx: px,
            cy: py,
            r: 3,
            class: "wb-live-pulse-dot is-status-active wb-status-wait",
            "aria-hidden": "true",
          })
        );
      }

      let textStartX = node.x + 14;
      if (node.brandIcon || node.uiIcon) {
        const iconHref = node.brandIcon
          ? node.brandIcon.startsWith("#")
            ? node.brandIcon
            : `#brand-${node.brandIcon}`
          : node.uiIcon!.startsWith("#")
            ? node.uiIcon!
            : `#wb-ico-${node.uiIcon!}`;
        const useEl = svgEl("use", {
          href: iconHref,
          x: node.x + 12,
          y: node.y + (node.h > 64 ? 14 : (node.h - 20) / 2),
          width: 20,
          height: 20,
          class: node.brandIcon ? "wb-brand-icon" : "wb-ui-icon",
        });
        g.appendChild(useEl);
        textStartX = node.x + 40;
      }

      const hasBar = typeof node.barRatio === "number";
      const hasSegments = Boolean(node.segments && node.segments.length > 0);
      const hasAgentLabel = Boolean(node.agentLabel && node.agentLabel.trim().length > 0);
      const hasChips = Boolean(
        node.chips && node.chips.length > 0 && node.h >= 68 && !hasBar && !hasSegments && !hasAgentLabel
      );
      const hasVisualMetric = hasBar || hasSegments;
      const issueChipsReserveW =
        node.issueChips && node.issueChips.length > 0
          ? node.issueChips.reduce((acc, ic) => acc + Math.max(26, ic.id.length * 6.5 + 10) + 4, 4)
          : nodeIsLive
            ? 14
            : 0;
      const maxLabelW = Math.max(40, node.x + node.w - textStartX - 12 - issueChipsReserveW);
      const allowWrap = node.h >= 84 && !hasVisualMetric && !hasAgentLabel;
      const approxCharsPerLine = Math.max(12, Math.floor(maxLabelW / 7.1));
      const titleLines = allowWrap
        ? wrapTitleTwoLines(node.label, approxCharsPerLine)
        : [node.label];
      const isTwoLine = titleLines.length > 1;

      const labelY = hasAgentLabel
        ? node.y + 24
        : isTwoLine
          ? node.y + 22
          : hasVisualMetric
            ? node.y + 20
            : node.sublabel
              ? node.y + (hasChips && node.h < 84 ? 22 : 26)
              : node.y + node.h / 2 + 4;

      const labelEl = svgEl("text", {
        x: textStartX,
        y: labelY,
        class: "wb-node-label",
      });

      if (isTwoLine) {
        titleLines.forEach((lineText, lineIdx) => {
          const tspan = svgEl("tspan", {
            x: textStartX,
            dy: lineIdx === 0 ? 0 : 16,
          });
          tspan.textContent = lineText;
          labelEl.appendChild(tspan);
          nodeLabelsToRefine.push({ text: tspan, maxW: maxLabelW, fullText: lineText });
        });
      } else {
        labelEl.textContent = node.label;
        nodeLabelsToRefine.push({ text: labelEl, maxW: maxLabelW, fullText: node.label });
      }
      g.appendChild(labelEl);

      if (node.sublabel) {
        const subY = hasAgentLabel
          ? node.y + 44
          : isTwoLine
            ? node.y + 54
            : hasVisualMetric
              ? node.y + 36
              : node.y + (hasChips && node.h < 84 ? 38 : 44);
        const subEl = svgEl("text", {
          x: textStartX,
          y: subY,
          class: "wb-node-sublabel",
        });
        subEl.textContent = node.sublabel;
        g.appendChild(subEl);
        nodeLabelsToRefine.push({ text: subEl, maxW: maxLabelW, fullText: node.sublabel });
      }

      if (hasAgentLabel && node.agentLabel) {
        const rtIconId = runtimeIconId(node.runtime, node.agentLabel);
        let agentTextX = textStartX;
        let agentMaxW = maxLabelW;
        if (rtIconId) {
          g.appendChild(
            svgEl("use", {
              href: `#${rtIconId}`,
              x: textStartX,
              y: node.y + node.h - 24,
              width: 12,
              height: 12,
              class: "wb-runtime-ico wb-node-runtime-ico",
              "aria-hidden": "true",
            })
          );
          agentTextX = textStartX + 16;
          agentMaxW = Math.max(32, maxLabelW - 16);
        }
        const agentEl = svgEl("text", {
          x: agentTextX,
          y: node.y + node.h - 14,
          class: "wb-node-agent-label",
        });
        agentEl.textContent = node.agentLabel;
        g.appendChild(agentEl);
        nodeLabelsToRefine.push({ text: agentEl, maxW: agentMaxW, fullText: node.agentLabel });
      }

      // Proportional volume bar / rate-limit gauge (V1 Coverage Pipeline, T2 Source Scope)
      if (hasBar && typeof node.barRatio === "number") {
        const clamped = Math.max(0, Math.min(1, node.barRatio));
        const barX = node.x + 12;
        const barY = node.y + node.h - 20;
        const labelReserve = node.barLabel ? Math.max(36, node.barLabel.length * 6.5 + 8) : 0;
        const trackW = Math.max(24, node.w - 24 - labelReserve);
        const barH = 8;

        const isNotRunBar =
          (node.status ?? "").toLowerCase() === "not run" ||
          (node.status ?? "").toLowerCase() === "not-run";
        g.appendChild(
          svgEl("rect", {
            x: barX,
            y: barY,
            width: trackW,
            height: barH,
            rx: 1,
            class: `wb-svg-bar-track${isNotRunBar ? " is-neutral is-not-run" : ""}`,
          })
        );
        if (clamped > 0) {
          g.appendChild(
            svgEl("rect", {
              x: barX,
              y: barY,
              width: Math.max(2, Math.round(trackW * clamped)),
              height: barH,
              rx: 1,
              class: `wb-svg-bar-fill ${statusClass(node.status)} is-${nodeTone}`,
              "data-bar-ratio": String(clamped),
            })
          );
        }
        if (node.barLabel) {
          const bl = svgEl("text", {
            x: node.x + node.w - 12,
            y: barY + 7.5,
            "text-anchor": "end",
            class: "wb-svg-bar-label",
          });
          bl.textContent = node.barLabel;
          g.appendChild(bl);
        }
      }

      // Stacked monochrome horizontal bar segments (I1 Severity by Layer)
      if (hasSegments && node.segments) {
        const segX0 = node.x + 12;
        const segW = Math.max(40, node.w - 24);
        const segH = node.h >= 68 ? 16 : 12;
        const segY = node.y + node.h - segH - 10;
        const defaultShades = ["ink", "dark", "mid", "light", "pale"] as const;
        const totalVal = node.segments.reduce((acc, s) => acc + Math.max(0, s.value), 0);

        g.appendChild(
          svgEl("rect", {
            x: segX0,
            y: segY,
            width: segW,
            height: segH,
            rx: 1,
            class: "wb-svg-seg-track",
          })
        );

        let curX = segX0;
        node.segments.forEach((seg, sIdx) => {
          const share =
            typeof seg.ratio === "number"
              ? Math.max(0, Math.min(1, seg.ratio))
              : totalVal > 0
                ? Math.max(0, seg.value) / totalVal
                : 0;
          const sw = sIdx === node.segments!.length - 1
            ? Math.max(0, segX0 + segW - curX)
            : Math.round(segW * share);
          if (sw <= 0) return;
          const shade = seg.shade ?? defaultShades[sIdx % defaultShades.length] ?? "mid";
          const segRect = svgEl("rect", {
            x: curX,
            y: segY,
            width: sw,
            height: segH,
            class: `wb-svg-seg wb-seg-${shade}`,
            "data-seg-label": seg.label,
            "data-seg-value": String(seg.value),
          });
          const titleElSeg = svgEl("title");
          titleElSeg.textContent = `${seg.label}: ${seg.value}`;
          segRect.appendChild(titleElSeg);
          g.appendChild(segRect);

          if (sw >= 24 && segH >= 14) {
            const st = svgEl("text", {
              x: curX + sw / 2,
              y: segY + segH - 4,
              "text-anchor": "middle",
              class: `wb-svg-seg-text wb-seg-text-${shade}`,
            });
            st.textContent = String(seg.value);
            g.appendChild(st);
          }
          curX += sw;
        });
      }

      if (hasChips && node.chips) {
        let chipX = node.x + 12;
        const chipH = 22;
        const chipY = node.y + node.h - (node.h >= 84 ? 28 : 26);
        for (const chip of node.chips) {
          const cw = Math.max(36, chip.length * 6.2 + 14);
          if (chipX + cw > node.x + node.w - 8) break;
          g.appendChild(
            svgEl("rect", {
              x: chipX,
              y: chipY,
              width: cw,
              height: chipH,
              rx: 2,
              class: "wb-node-chip-bg",
            })
          );
          const ct = svgEl("text", {
            x: chipX + cw / 2,
            y: chipY + 14.5,
            "text-anchor": "middle",
            class: "wb-node-chip-text",
          });
          ct.textContent = chip;
          g.appendChild(ct);
          chipX += cw + 6;
        }
      }

      // Cutover pin marker (e.g. R10/R11 vertical cutover pin on pipeline stages)
      if (node.cutoverPin) {
        const pinX = node.x + node.w - 10;
        const pinTopY = node.y - 16;
        g.appendChild(
          svgEl("line", {
            x1: pinX,
            y1: pinTopY + 12,
            x2: pinX,
            y2: node.y + node.h,
            class: "wb-svg-cutover-line",
          })
        );
        const pinW = Math.max(26, node.cutoverPin.length * 6.5 + 10);
        g.appendChild(
          svgEl("rect", {
            x: pinX - pinW / 2,
            y: pinTopY - 4,
            width: pinW,
            height: 16,
            rx: 2,
            class: "wb-svg-cutover-pin-bg",
          })
        );
        const pinText = svgEl("text", {
          x: pinX,
          y: pinTopY + 7.5,
          "text-anchor": "middle",
          class: "wb-svg-cutover-pin-text",
        });
        pinText.textContent = node.cutoverPin;
        g.appendChild(pinText);
      }

      // Circled monochrome step balloon (1)..(6) (S1 Architecture)
      if (node.stepBalloon !== undefined && String(node.stepBalloon).trim() !== "") {
        const bg = svgEl("g", {
          class: "wb-step-balloon",
          "data-step-balloon": String(node.stepBalloon),
        });
        const bx = node.x + 4;
        const by = node.y + 4;
        bg.appendChild(
          svgEl("circle", {
            cx: bx,
            cy: by,
            r: 10,
            class: "wb-step-balloon-bg",
          })
        );
        const bt = svgEl("text", {
          x: bx,
          y: by + 3.5,
          "text-anchor": "middle",
          class: "wb-step-balloon-text",
        });
        bt.textContent = String(node.stepBalloon);
        bg.appendChild(bt);
        g.appendChild(bg);
      }

      // Inline clickable issue tabs (R10/R11) anchored on node top-right
      if (node.issueChips && node.issueChips.length > 0) {
        let rightEdge = node.x + node.w - 8;
        const chipY = node.y + 7;
        for (let i = node.issueChips.length - 1; i >= 0; i--) {
          const ic = node.issueChips[i]!;
          const cw = Math.max(26, ic.id.length * 6.5 + 10);
          const cx = rightEdge - cw;
          const ig = svgEl("g", {
            class: `wb-svg-iss-chip${ic.severity ? ` ${statusClass(ic.severity)}` : ""}`,
            "data-issue-id": ic.id,
            "data-wb-target": ic.targetId,
            role: ic.targetId ? "button" : undefined,
            tabindex: ic.targetId ? 0 : undefined,
          });
          ig.appendChild(
            svgEl("rect", {
              x: cx,
              y: chipY,
              width: cw,
              height: 18,
              rx: 2,
              class: "wb-svg-iss-chip-bg",
            })
          );
          const it = svgEl("text", {
            x: cx + cw / 2,
            y: chipY + 12.5,
            "text-anchor": "middle",
            class: "wb-svg-iss-chip-text",
          });
          it.textContent = ic.id;
          ig.appendChild(it);
          if (ic.targetId) {
            ig.style.cursor = "pointer";
            ig.addEventListener("click", (ev) => {
              ev.stopPropagation();
              callbacks.onSelectTarget(ic.targetId!);
            });
            ig.addEventListener("keydown", (ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                ev.stopPropagation();
                callbacks.onSelectTarget(ic.targetId!);
              }
            });
          }
          g.appendChild(ig);
          rightEdge = cx - 4;
        }
      }

      const connectedIds = incidentEdgeIds.get(node.id) ?? [];
      const setHoverHighlight = (active: boolean): void => {
        g.classList.toggle("is-hover-source", active);
        for (const eid of connectedIds) {
          const ep = edgePathMap.get(eid);
          if (ep) ep.classList.toggle("is-hover-connected", active);
        }
      };
      g.addEventListener("mouseenter", () => setHoverHighlight(true));
      g.addEventListener("mouseleave", () => setHoverHighlight(false));
      g.addEventListener("focusin", () => setHoverHighlight(true));
      g.addEventListener("focusout", () => setHoverHighlight(false));

      if (node.targetId) {
        g.style.cursor = "pointer";
        g.addEventListener("click", (ev) => {
          ev.stopPropagation();
          callbacks.onSelectTarget(node.targetId!);
        });
        g.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            callbacks.onSelectTarget(node.targetId!);
          }
        });
      }

      nodesLayer.appendChild(g);
      nodeElMap.set(node.id, g);
    }

    vp.appendChild(nodesLayer);
    vp.appendChild(labelsLayer);

    // Packet overlay for opt-in causal playback
    packetEl = svgEl("circle", {
      r: 5,
      cx: -50,
      cy: -50,
      class: "wb-packet-dot",
      opacity: 0,
    });
    vp.appendChild(packetEl);

    currentSvg = svg;
    canvasWrap.appendChild(svg);
    applyViewportTransform();
    syncSelectedVisual();
    applyStepVisual();

    // Runtime getComputedTextLength() refinement so no label clips
    const refineTextMeasurements = (): void => {
      for (const item of labelNodesToMeasure) {
        if (typeof item.text.getComputedTextLength !== "function") continue;
        const measured = item.text.getComputedTextLength();
        if (measured > 0) {
          const padW = measured + 14;
          const clampedX = Math.max(
            6,
            Math.min(effectiveW - padW - 6, item.anchor.x - padW / 2)
          );
          item.bg.setAttribute("x", String(clampedX));
          item.bg.setAttribute("width", String(padW));
          item.text.setAttribute("x", String(clampedX + padW / 2));
        }
      }
      for (const item of nodeLabelsToRefine) {
        if (typeof item.text.getComputedTextLength !== "function") continue;
        let current = item.fullText;
        while (current.length > 4 && item.text.getComputedTextLength() > item.maxW) {
          current = current.slice(0, -2) + "…";
          item.text.textContent = current;
        }
      }
    };

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(refineTextMeasurements);
    } else {
      refineTextMeasurements();
    }
  };

  // Drag pan + wheel zoom
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let panStartX = 0;
  let panStartY = 0;

  canvasWrap.addEventListener("pointerdown", (ev) => {
    if ((ev.target as Element | null)?.closest("[data-wb-target]")) return;
    dragging = true;
    dragStartX = ev.clientX;
    dragStartY = ev.clientY;
    panStartX = panX;
    panStartY = panY;
    canvasWrap.classList.add("is-panning");
  });

  const onPointerMove = (ev: PointerEvent): void => {
    if (!dragging) return;
    panX = panStartX + (ev.clientX - dragStartX);
    panY = panStartY + (ev.clientY - dragStartY);
    applyViewportTransform();
  };

  const onPointerUp = (): void => {
    if (!dragging) return;
    dragging = false;
    canvasWrap.classList.remove("is-panning");
  };

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);

  canvasWrap.addEventListener(
    "wheel",
    (ev) => {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 0.1 : -0.1;
      zoom = Math.max(0.5, Math.min(2.4, Math.round((zoom + delta) * 100) / 100));
      applyViewportTransform();
    },
    { passive: false }
  );

  // Selection sync
  const syncSelectedVisual = (): void => {
    for (const g of nodeElMap.values()) {
      const tid = g.getAttribute("data-wb-target");
      g.classList.toggle("is-selected", Boolean(selectedTargetId && tid === selectedTargetId));
    }
  };

  // Opt-in causal step playback transport (.wb-tp monochrome segmented transport)
  let transportEl: HTMLElement | null = null;
  let playBtn: HTMLButtonElement | null = null;
  let stepCounterEl: HTMLElement | null = null;
  let stepTitleEl: HTMLElement | null = null;
  let stepCaptionEl: HTMLElement | null = null;

  const stopPacketAnimation = (): void => {
    if (packetRaf !== null) {
      cancelAnimationFrame(packetRaf);
      packetRaf = null;
    }
    if (packetEl) {
      packetEl.setAttribute("opacity", "0");
    }
  };

  const animatePacket = (edgeId: string): void => {
    stopPacketAnimation();
    if (!packetEl || prefersReducedMotion()) return;
    const path = edgePathMap.get(edgeId);
    if (!path || typeof path.getTotalLength !== "function") return;
    const total = path.getTotalLength();
    if (total <= 0) return;

    const start = performance.now();
    const duration = 950;
    const dot = packetEl;

    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / duration);
      // Asymmetric expo-out progress curve
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -8 * t);
      const pt = path.getPointAtLength(eased * total);
      // Scale/fade envelope on entry & arrival
      const envelope = t < 0.15 ? t / 0.15 : t > 0.85 ? (1 - t) / 0.15 : 1;
      dot.setAttribute("cx", String(pt.x));
      dot.setAttribute("cy", String(pt.y));
      dot.setAttribute("r", String(3.5 + envelope * 2.5));
      dot.setAttribute("opacity", String(Math.max(0, Math.min(1, envelope))));
      if (t < 1) {
        packetRaf = requestAnimationFrame(tick);
      } else {
        packetRaf = null;
      }
    };
    packetRaf = requestAnimationFrame(tick);
  };

  const applyStepVisual = (): void => {
    stopPacketAnimation();
    const currentSteps = getActiveSteps();
    const markerBase = `wb-arrow-${spec.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const step = activeStepIndex >= 0 ? currentSteps[activeStepIndex] : undefined;
    const activeNodes = step && Array.isArray(step.activeNodeIds) ? step.activeNodeIds : [];
    const activeEdges = step && Array.isArray(step.activeEdgeIds) ? step.activeEdgeIds : [];

    for (const [id, g] of nodeElMap.entries()) {
      const isActive = step ? activeNodes.includes(id) : false;
      const isDimmed = Boolean(step) && !isActive;
      g.classList.toggle("is-step-active", isActive);
      g.classList.toggle("is-step-dimmed", isDimmed);
    }

    for (const [id, path] of edgePathMap.entries()) {
      const isActive = step ? activeEdges.includes(id) : false;
      const isDimmed = Boolean(step) && !isActive;
      path.classList.toggle("is-energized", isActive);
      path.classList.toggle("is-step-dimmed", isDimmed);
      path.setAttribute(
        "marker-end",
        `url(#${isActive ? `${markerBase}-active` : markerBase})`
      );
    }

    for (const item of stepStripCardEls) {
      const on = activeStepIndex >= 0 && item.stepIdx === activeStepIndex;
      item.el.classList.toggle("is-active", on);
      item.el.setAttribute("aria-pressed", String(on));
    }

    if (stepCounterEl && stepCaptionEl) {
      if (!step) {
        stepCounterEl.textContent = `– / ${currentSteps.length}`;
        if (stepTitleEl) stepTitleEl.textContent = "Step playback idle";
        stepCaptionEl.textContent = "Select a step, or click Play / Next to trace causal flow.";
      } else {
        stepCounterEl.textContent = `${activeStepIndex + 1} / ${currentSteps.length}`;
        if (stepTitleEl) stepTitleEl.textContent = step.title;
        stepCaptionEl.textContent = step.caption;
        const packetEdge = step.packetEdgeId ?? activeEdges[0];
        if (packetEdge) {
          animatePacket(packetEdge);
        }
      }
    }
  };

  const stopPlayback = (): void => {
    if (playTimer !== null) {
      window.clearInterval(playTimer);
      playTimer = null;
    }
    if (playBtn) {
      playBtn.textContent = "Play";
      playBtn.classList.remove("is-playing");
      playBtn.setAttribute("aria-pressed", "false");
    }
  };

  const stepTo = (idx: number): void => {
    const currentSteps = getActiveSteps();
    if (currentSteps.length === 0) return;
    if (idx < 0) {
      activeStepIndex = -1;
    } else if (idx >= currentSteps.length) {
      activeStepIndex = 0;
    } else {
      activeStepIndex = idx;
    }
    applyStepVisual();
  };

  const togglePlayback = (): void => {
    const currentSteps = getActiveSteps();
    if (currentSteps.length === 0) return;
    if (playTimer !== null) {
      stopPlayback();
      return;
    }
    if (activeStepIndex < 0) {
      stepTo(0);
    } else {
      stepTo((activeStepIndex + 1) % currentSteps.length);
    }
    if (playBtn) {
      playBtn.textContent = "Pause";
      playBtn.classList.add("is-playing");
      playBtn.setAttribute("aria-pressed", "true");
    }
    playTimer = window.setInterval(() => {
      const stepsNow = getActiveSteps();
      if (activeStepIndex + 1 >= stepsNow.length) {
        stopPlayback();
        return;
      }
      stepTo(activeStepIndex + 1);
    }, prefersReducedMotion() ? 1800 : 1600);
  };

  if (hasAnySteps) {
    transportEl = document.createElement("div");
    transportEl.className = "wb-transport wb-tp";

    const segGroup = document.createElement("div");
    segGroup.className = "wb-tp-seg";
    segGroup.setAttribute("role", "group");
    segGroup.setAttribute("aria-label", "Step playback controls");

    const btnPrev = mkBtn("Prev", "Previous step (ArrowLeft)", () => {
      stopPlayback();
      stepTo(activeStepIndex <= 0 ? -1 : activeStepIndex - 1);
    });
    btnPrev.className = "wb-btn wb-tp-btn";

    playBtn = mkBtn("Play", "Play or pause causal trace (Space)", () => togglePlayback());
    playBtn.className = "wb-btn wb-tp-btn wb-tp-play";
    playBtn.setAttribute("aria-pressed", "false");

    const btnNext = mkBtn("Next", "Next step (ArrowRight)", () => {
      stopPlayback();
      const len = getActiveSteps().length;
      stepTo(activeStepIndex + 1 >= len ? 0 : activeStepIndex + 1);
    });
    btnNext.className = "wb-btn wb-tp-btn";

    stepCounterEl = document.createElement("span");
    stepCounterEl.className = "wb-tp-count wb-tabular";

    segGroup.append(btnPrev, playBtn, btnNext, stepCounterEl);

    const readout = document.createElement("div");
    readout.className = "wb-tp-readout";
    stepTitleEl = document.createElement("span");
    stepTitleEl.className = "wb-tp-title";
    stepCaptionEl = document.createElement("span");
    stepCaptionEl.className = "wb-transport-caption";
    readout.append(stepTitleEl, stepCaptionEl);

    transportEl.append(segGroup, readout);
    root.appendChild(transportEl);

    root.addEventListener("keydown", (ev) => {
      const len = getActiveSteps().length;
      if (len === 0) return;
      if (ev.key === "ArrowRight") {
        ev.preventDefault();
        stopPlayback();
        stepTo(activeStepIndex + 1 >= len ? 0 : activeStepIndex + 1);
      } else if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        stopPlayback();
        stepTo(activeStepIndex <= 0 ? -1 : activeStepIndex - 1);
      } else if (ev.key === " " && document.activeElement === root) {
        ev.preventDefault();
        togglePlayback();
      }
    });
  }

  // Inline trimmed legend (ul.wb-lgd) underneath
  const legendItems: FigureLegendItem[] = spec.legend ?? [];
  if (legendItems.length > 0) {
    const ul = document.createElement("ul");
    ul.className = "wb-lgd";
    for (const item of legendItems) {
      const li = document.createElement("li");
      li.className = "wb-lgd-item";
      const sw = document.createElement("span");
      sw.className = `wb-lgd-swatch wb-lgd-${item.kind ?? "data"}`;
      sw.setAttribute("aria-hidden", "true");
      if (item.swatch) sw.textContent = item.swatch;
      const lbl = document.createElement("span");
      lbl.className = "wb-lgd-label";
      lbl.textContent = item.label;
      li.append(sw, lbl);
      ul.appendChild(li);
    }
    root.appendChild(ul);
  }

  renderStepStrip();

  // Narrow-screen vertical recomposition via ResizeObserver
  const narrowBreak = spec.narrowBreakPx ?? 720;
  const checkLayout = (): void => {
    const width = root.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 1024);
    const shouldBeVertical = width > 0 && width < narrowBreak;
    if (!currentSvg || shouldBeVertical !== isVertical) {
      zoom = 1;
      panX = 0;
      panY = 0;
      renderSvg(shouldBeVertical);
    }
  };

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => checkLayout());
    resizeObserver.observe(root);
  }
  renderSvg(typeof window !== "undefined" ? window.innerWidth < narrowBreak : false);

  return {
    element: root,
    setSelectedTarget(targetId: string | null) {
      selectedTargetId = targetId;
      syncSelectedVisual();
    },
    destroy() {
      stopPlayback();
      stopPacketAnimation();
      resizeObserver?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    },
  };
}

/**
 * Generates a milestone-grouped FigureDiagramSpec for a Task & Coverage Graph DAG.
 */
export function buildTaskDagSpec(graph: TaskGraphSpec): FigureDiagramSpec {
  const taskById = new Map(graph.tasks.map((t) => [t.taskId, t]));
  const depthMemo = new Map<string, number>();

  const computeDepth = (taskId: string, visiting: Set<string>): number => {
    const cached = depthMemo.get(taskId);
    if (cached !== undefined) return cached;
    if (visiting.has(taskId)) return 0;
    const task = taskById.get(taskId);
    if (!task) return 0;
    visiting.add(taskId);
    let maxDepDepth = -1;
    for (const dep of task.dependsOn ?? []) {
      if (!taskById.has(dep) || dep === taskId) continue;
      const d = computeDepth(dep, visiting);
      if (d > maxDepDepth) maxDepDepth = d;
    }
    visiting.delete(taskId);
    const depth = maxDepDepth + 1;
    depthMemo.set(taskId, depth);
    return depth;
  };

  const waves = new Map<number, typeof graph.tasks>();
  let maxWave = 0;
  for (const task of graph.tasks) {
    const wave = computeDepth(task.taskId, new Set<string>());
    if (wave > maxWave) maxWave = wave;
    const list = waves.get(wave) ?? [];
    list.push(task);
    waves.set(wave, list);
  }

  const nodeW = 256;
  const nodeH = 94;
  const colGap = 76;
  const rowGap = 28;
  const padX = 32;
  const padY = 32;

  const taskStatusGlyph = (status: string): string => {
    const s = status.trim().toLowerCase();
    if (s === "done" || s === "complete") return "✓";
    if (s === "in-progress" || s === "in progress") return "◐";
    if (s === "blocked" || s === "failed") return "×";
    return "○";
  };

  const containers: FigureContainer[] = [];
  const nodes: FigureNode[] = [];
  let maxH = 180;
  const waveCount = graph.tasks.length > 0 ? maxWave + 1 : 1;

  for (let waveIdx = 0; waveIdx < waveCount; waveIdx++) {
    const waveTasks = waves.get(waveIdx) ?? [];
    const cx = padX + waveIdx * (nodeW + colGap);
    const colH =
      waveTasks.length > 0
        ? padY * 2 + waveTasks.length * nodeH + Math.max(0, waveTasks.length - 1) * rowGap
        : 180;
    if (colH > maxH) maxH = colH;

    waveTasks.forEach((task, rowIdx) => {
      const commitTag = task.receiptCommit ? ` · ${task.receiptCommit.slice(0, 8)}` : "";
      const agentText = formatAgentAttribution(task.agent, task.owner);
      nodes.push({
        id: task.taskId,
        label: `${taskStatusGlyph(task.status)} ${task.title}`,
        sublabel: `${task.taskId}${commitTag}`,
        agentLabel: agentText || undefined,
        runtime: task.agent?.runtime ?? task.agent?.model ?? task.owner,
        x: cx,
        y: padY + rowIdx * (nodeH + rowGap),
        w: nodeW,
        h: nodeH,
        targetId: task.targetId,
        status: task.status,
        level: 2,
        chips: [],
        stageIndex: waveIdx,
      });
    });
  }

  // Multi-wave obstacle bypass: detect any edge spanning >= 2 waves whose direct horizontal
  // path would intersect an intermediate-wave task card, and route it cleanly around obstacles
  // via dedicated top (above row 0) or bottom (below lowest obstacle) orthogonal bypass lanes.
  const nodeById = new Map<string, FigureNode>(nodes.map((n) => [n.id, n]));
  const waveOfTask = new Map<string, number>();
  for (let wIdx = 0; wIdx < waveCount; wIdx++) {
    for (const t of waves.get(wIdx) ?? []) {
      waveOfTask.set(t.taskId, wIdx);
    }
  }

  interface RawDagEdge {
    id: string;
    from: string;
    to: string;
    strokeClass: EdgeStrokeClass;
    bypass?: "top" | "bottom";
    bypassLane?: number;
  }

  const rawEdges: RawDagEdge[] = [];
  let topLaneCount = 0;
  let bottomLaneCount = 0;

  for (const task of graph.tasks) {
    for (const dep of task.dependsOn ?? []) {
      if (!taskById.has(dep) || dep === task.taskId) continue;
      const fn = nodeById.get(dep);
      const tn = nodeById.get(task.taskId);
      const wFrom = waveOfTask.get(dep) ?? 0;
      const wTo = waveOfTask.get(task.taskId) ?? 0;
      const rec: RawDagEdge = {
        id: `dag-${dep}-to-${task.taskId}`,
        from: dep,
        to: task.taskId,
        strokeClass: task.status === "blocked" ? "wb-edge-cmd" : "wb-edge-data",
      };

      if (fn && tn && wTo - wFrom > 1) {
        const y1 = fn.y + fn.h / 2;
        const y2 = tn.y + tn.h / 2;
        const spanMinY = Math.min(y1, y2) - 22;
        const spanMaxY = Math.max(y1, y2) + 22;
        const collidesIntermediate = nodes.some((cand) => {
          const cw = waveOfTask.get(cand.id) ?? -1;
          if (cw <= wFrom || cw >= wTo) return false;
          return cand.y - 8 <= spanMaxY && cand.y + cand.h + 8 >= spanMinY;
        });
        if (collidesIntermediate) {
          if (fn.y === padY && tn.y === padY) {
            rec.bypass = "top";
            rec.bypassLane = topLaneCount++;
          } else {
            rec.bypass = "bottom";
            rec.bypassLane = bottomLaneCount++;
          }
        }
      }
      rawEdges.push(rec);
    }
  }

  const lanePitch = 18;
  const topShift = topLaneCount > 0 ? topLaneCount * lanePitch + 12 : 0;
  if (topShift > 0) {
    for (const n of nodes) {
      n.y += topShift;
    }
    maxH += topShift;
  }

  const maxNodeBottom = nodes.reduce((acc, n) => Math.max(acc, n.y + n.h), padY + nodeH);
  const bottomBaseY = maxNodeBottom + 20;
  if (bottomLaneCount > 0) {
    maxH = Math.max(maxH, bottomBaseY + (bottomLaneCount - 1) * lanePitch + 24);
  }

  const edges: FigureEdge[] = rawEdges.map((rec) => {
    if (!rec.bypass) {
      return {
        id: rec.id,
        from: rec.from,
        to: rec.to,
        fromSide: "right",
        toSide: "left",
        strokeClass: rec.strokeClass,
      };
    }
    const fn = nodeById.get(rec.from)!;
    const tn = nodeById.get(rec.to)!;
    const laneIdx = rec.bypassLane ?? 0;
    const laneY =
      rec.bypass === "top"
        ? padY + topShift - 18 - laneIdx * lanePitch
        : bottomBaseY + laneIdx * lanePitch;
    // Stay strictly inside the 76px horizontal gutters immediately after wFrom and before wTo
    const exitX = fn.x + fn.w + 20 + (laneIdx % 3) * 12;
    const entryX = tn.x - 20 - (laneIdx % 3) * 12;
    return {
      id: rec.id,
      from: rec.from,
      to: rec.to,
      fromSide: "right",
      toSide: "left",
      strokeClass: rec.strokeClass,
      waypoints: [
        { x: exitX, y: laneY },
        { x: entryX, y: laneY },
      ],
    };
  });

  const totalW = Math.max(
    560,
    padX * 2 + waveCount * nodeW + Math.max(0, waveCount - 1) * colGap
  );
  return {
    id: `dag-${graph.graphId}`,
    title: graph.title,
    width: totalW,
    height: maxH,
    containers,
    nodes,
    edges,
    narrowBreakPx: 680,
    targetId: graph.targetId,
  };
}
