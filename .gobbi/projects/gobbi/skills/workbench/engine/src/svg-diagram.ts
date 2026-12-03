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

import { statusClass } from "./state";
import type {
  EdgeStrokeClass,
  FigureContainer,
  FigureDiagramSpec,
  FigureEdge,
  FigureNode,
  FigurePoint,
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

function chooseSides(
  from: FigureNode,
  to: FigureNode,
  fromSide?: "left" | "right" | "top" | "bottom",
  toSide?: "left" | "right" | "top" | "bottom"
): { from: Anchor; to: Anchor } {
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

  return {
    from: anchorPoint(from, resolvedFrom),
    to: anchorPoint(to, resolvedTo),
  };
}

function anchorPoint(node: FigureNode, side: Anchor["side"]): Anchor {
  switch (side) {
    case "left":
      return { x: node.x, y: node.y + node.h / 2, side };
    case "right":
      return { x: node.x + node.w, y: node.y + node.h / 2, side };
    case "top":
      return { x: node.x + node.w / 2, y: node.y, side };
    case "bottom":
      return { x: node.x + node.w / 2, y: node.y + node.h, side };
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
  edge: FigureEdge
): FigurePoint[] {
  const { from: a, to: b } = chooseSides(from, to, edge.fromSide, edge.toSide);
  if (edge.waypoints && edge.waypoints.length > 0) {
    return simplifyCollinear([{ x: a.x, y: a.y }, ...edge.waypoints, { x: b.x, y: b.y }]);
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
  const gapY = 42;
  let y = padY;

  const nodes: FigureNode[] = ordered.map((n) => {
    const h = Math.max(70, Math.min(n.h, 96));
    const placed: FigureNode = { ...n, x: padX, y, w: cardW, h };
    y += h + gapY;
    return placed;
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edges: FigureEdge[] = spec.edges.map((e) => {
    const fromNode = nodeMap.get(e.from);
    const toNode = nodeMap.get(e.to);
    if (fromNode && toNode) {
      const goingDown = toNode.y >= fromNode.y;
      return {
        ...e,
        waypoints: undefined,
        fromSide: goingDown ? "bottom" : "right",
        toSide: goingDown ? "top" : "right",
      };
    }
    return { ...e, waypoints: undefined };
  });

  return {
    ...spec,
    width: cardW + padX * 2 + 24,
    height: Math.max(240, y + padY - gapY + 16),
    containers: [],
    nodes,
    edges,
  };
}

export interface FigureStageCallbacks {
  onSelectTarget: (targetId: string) => void;
  selectedTargetId?: string | null;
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
  root.className = "wb-figure-stage";
  root.setAttribute("tabindex", "0");
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", spec.title);
  if (spec.targetId) {
    root.setAttribute("data-wb-target", spec.targetId);
  }

  let selectedTargetId: string | null = callbacks.selectedTargetId ?? null;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let isVertical = false;
  let activeStepIndex = -1; // Opt-in only: never autoplays!
  let playTimer: number | null = null;
  let packetRaf: number | null = null;

  // Toolbar: Title + Pan/Zoom/Fit + Layout indicator
  const toolbar = document.createElement("div");
  toolbar.className = "wb-figure-toolbar";

  const titleWrap = document.createElement("div");
  titleWrap.className = "wb-figure-title-wrap";
  const titleEl = document.createElement("span");
  titleEl.className = "wb-figure-title";
  titleEl.textContent = spec.title;
  titleWrap.appendChild(titleEl);

  const layoutBadge = document.createElement("span");
  layoutBadge.className = "wb-badge wb-status-neutral";
  layoutBadge.textContent = "Wide";
  titleWrap.appendChild(layoutBadge);

  const controls = document.createElement("div");
  controls.className = "wb-figure-controls";

  const zoomReadout = document.createElement("span");
  zoomReadout.className = "wb-figure-zoom-readout";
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
      class: "wb-diagram-svg",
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

    // 1. Multi-level surface containers (.wb-el-1..4)
    const containersLayer = svgEl("g", { class: "wb-layer-containers" });
    for (const c of activeSpec.containers ?? []) {
      const cg = svgEl("g", {
        class: `wb-container wb-el-${c.level}`,
        "data-wb-target": c.targetId,
      });
      cg.appendChild(
        svgEl("rect", {
          x: c.x,
          y: c.y,
          width: c.w,
          height: c.h,
          rx: Math.max(8, 16 - c.level * 2),
          class: `wb-container-rect wb-el-${c.level}`,
        })
      );
      const label = svgEl("text", {
        x: c.x + 14,
        y: c.y + 20,
        class: "wb-container-label",
      });
      label.textContent = c.label;
      cg.appendChild(label);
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

    // 2. Orthogonal edges with 5px filleted elbows + wire-crossing bridges
    const nodeMap = new Map<string, FigureNode>(activeSpec.nodes.map((n) => [n.id, n]));
    const polylines: FigurePoint[][] = activeSpec.edges.map((e) => {
      const fn = nodeMap.get(e.from);
      const tn = nodeMap.get(e.to);
      if (!fn || !tn) return [];
      return computeOrthogonalPoints(fn, tn, e);
    });
    const verticalSegments = collectVerticalSegments(polylines);

    const edgesLayer = svgEl("g", { class: "wb-layer-edges" });
    const labelsLayer = svgEl("g", { class: "wb-layer-edge-labels" });
    const labelNodesToMeasure: Array<{
      text: SVGTextElement;
      bg: SVGRectElement;
      anchor: FigurePoint;
    }> = [];

    activeSpec.edges.forEach((edge, idx) => {
      const pts = polylines[idx] ?? [];
      if (pts.length < 2) return;
      const d = buildFilletedOrthogonalPath(pts, idx, verticalSegments, FILLET_RADIUS);
      const strokeCls: EdgeStrokeClass = edge.strokeClass ?? "wb-edge-data";

      const path = svgEl("path", {
        d,
        fill: "none",
        class: `wb-edge-path ${strokeCls}${edge.dashed ? " is-dashed" : ""}`,
        "marker-end": `url(#${markerId})`,
        "marker-start": edge.bidirectional ? `url(#${markerId})` : undefined,
        "data-edge-id": edge.id,
        "data-wb-target": edge.targetId,
      });
      edgesLayer.appendChild(path);
      edgePathMap.set(edge.id, path);

      if (edge.label) {
        const anchor = labelAnchorForPolyline(pts);
        const lg = svgEl("g", { class: "wb-wire-label-group" });
        const estW = Math.max(36, edge.label.length * 6.5 + 14);
        const bg = svgEl("rect", {
          x: anchor.x - estW / 2,
          y: anchor.y - 11,
          width: estW,
          height: 22,
          rx: 5,
          class: "wb-wire-label-bg",
        });
        const txt = svgEl("text", {
          x: anchor.x,
          y: anchor.y + 3.5,
          "text-anchor": "middle",
          class: "wb-wire-label",
          style: "paint-order: stroke; stroke-linejoin: round;",
        });
        txt.textContent = edge.label;
        lg.appendChild(bg);
        lg.appendChild(txt);
        labelsLayer.appendChild(lg);
        labelNodesToMeasure.push({ text: txt, bg, anchor });
      }
    });

    vp.appendChild(edgesLayer);

    // 3. Nodes with official icons, chips, and status tones
    const nodesLayer = svgEl("g", { class: "wb-layer-nodes" });
    const nodeLabelsToRefine: Array<{
      text: SVGTextContentElement;
      maxW: number;
      fullText: string;
    }> = [];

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

    for (const node of activeSpec.nodes) {
      const level = node.level ?? 2;
      const g = svgEl("g", {
        class: `wb-diagram-node wb-el-${level} ${statusClass(node.status)}`,
        "data-node-id": node.id,
        "data-wb-target": node.targetId,
        tabindex: node.targetId ? 0 : undefined,
        role: node.targetId ? "button" : undefined,
        "aria-label": node.targetId ? `${node.label}${node.sublabel ? ` — ${node.sublabel}` : ""}` : undefined,
      });

      g.appendChild(
        svgEl("rect", {
          x: node.x,
          y: node.y,
          width: node.w,
          height: node.h,
          rx: 10,
          class: `wb-node-rect wb-el-${level}`,
        })
      );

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

      const maxLabelW = Math.max(40, node.x + node.w - textStartX - 12);
      const hasChips = Boolean(node.chips && node.chips.length > 0 && node.h >= 68);
      const allowWrap = node.h >= 84;
      const approxCharsPerLine = Math.max(12, Math.floor(maxLabelW / 7.1));
      const titleLines = allowWrap
        ? wrapTitleTwoLines(node.label, approxCharsPerLine)
        : [node.label];
      const isTwoLine = titleLines.length > 1;

      const labelY = isTwoLine
        ? node.y + 22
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
        const subY = isTwoLine
          ? node.y + 54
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
              rx: 5,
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
            Math.min(w - padW - 6, item.anchor.x - padW / 2)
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

  // Opt-in causal step playback transport
  const steps = spec.steps ?? [];
  let transportEl: HTMLElement | null = null;
  let playBtn: HTMLButtonElement | null = null;
  let stepCounterEl: HTMLElement | null = null;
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
    const markerBase = `wb-arrow-${spec.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const step = activeStepIndex >= 0 ? steps[activeStepIndex] : undefined;

    for (const [id, g] of nodeElMap.entries()) {
      const isActive = step ? step.activeNodeIds.includes(id) : false;
      const isDimmed = Boolean(step) && !isActive;
      g.classList.toggle("is-step-active", isActive);
      g.classList.toggle("is-step-dimmed", isDimmed);
    }

    for (const [id, path] of edgePathMap.entries()) {
      const isActive = step ? step.activeEdgeIds.includes(id) : false;
      const isDimmed = Boolean(step) && !isActive;
      path.classList.toggle("is-energized", isActive);
      path.classList.toggle("is-step-dimmed", isDimmed);
      path.setAttribute(
        "marker-end",
        `url(#${isActive ? `${markerBase}-active` : markerBase})`
      );
    }

    if (stepCounterEl && stepCaptionEl) {
      if (!step) {
        stepCounterEl.textContent = `0 / ${steps.length}`;
        stepCaptionEl.textContent = "Step playback idle — click Play or Next to trace causal flow.";
      } else {
        stepCounterEl.textContent = `${activeStepIndex + 1} / ${steps.length}`;
        stepCaptionEl.textContent = `${step.title}: ${step.caption}`;
        const packetEdge = step.packetEdgeId ?? step.activeEdgeIds[0];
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
      playBtn.setAttribute("aria-pressed", "false");
    }
  };

  const stepTo = (idx: number): void => {
    if (steps.length === 0) return;
    if (idx < 0) {
      activeStepIndex = -1;
    } else if (idx >= steps.length) {
      activeStepIndex = 0;
    } else {
      activeStepIndex = idx;
    }
    applyStepVisual();
  };

  const togglePlayback = (): void => {
    if (steps.length === 0) return;
    if (playTimer !== null) {
      stopPlayback();
      return;
    }
    if (activeStepIndex < 0) {
      stepTo(0);
    } else {
      stepTo((activeStepIndex + 1) % steps.length);
    }
    if (playBtn) {
      playBtn.textContent = "Pause";
      playBtn.setAttribute("aria-pressed", "true");
    }
    playTimer = window.setInterval(() => {
      if (activeStepIndex + 1 >= steps.length) {
        stopPlayback();
        return;
      }
      stepTo(activeStepIndex + 1);
    }, prefersReducedMotion() ? 1800 : 1600);
  };

  if (steps.length > 0) {
    transportEl = document.createElement("div");
    transportEl.className = "wb-transport";

    const btnPrev = mkBtn("Prev", "Previous step (ArrowLeft)", () => {
      stopPlayback();
      stepTo(activeStepIndex <= 0 ? -1 : activeStepIndex - 1);
    });
    playBtn = mkBtn("Play", "Play or pause causal trace (Space)", () => togglePlayback());
    playBtn.className = "wb-btn wb-btn-primary";
    playBtn.setAttribute("aria-pressed", "false");
    const btnNext = mkBtn("Next", "Next step (ArrowRight)", () => {
      stopPlayback();
      stepTo(activeStepIndex + 1 >= steps.length ? 0 : activeStepIndex + 1);
    });

    stepCounterEl = document.createElement("span");
    stepCounterEl.className = "wb-badge wb-status-neutral wb-tabular";
    stepCaptionEl = document.createElement("span");
    stepCaptionEl.className = "wb-transport-caption";

    transportEl.append(btnPrev, playBtn, btnNext, stepCounterEl, stepCaptionEl);
    root.appendChild(transportEl);

    root.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight") {
        ev.preventDefault();
        stopPlayback();
        stepTo(activeStepIndex + 1 >= steps.length ? 0 : activeStepIndex + 1);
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
  const milestones = [...graph.milestones].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const byMilestone = new Map<string, typeof graph.tasks>();
  for (const m of milestones) {
    byMilestone.set(m.milestoneId, []);
  }
  for (const task of graph.tasks) {
    const list = byMilestone.get(task.milestoneId);
    if (list) {
      list.push(task);
    } else {
      byMilestone.set(task.milestoneId, [task]);
    }
  }

  const colW = 286;
  const colGap = 44;
  const nodeW = 252;
  const nodeH = 92;
  const rowGap = 24;
  const padX = 24;
  const padY = 24;
  const headerOffset = 42;

  const containers: FigureContainer[] = [];
  const nodes: FigureNode[] = [];
  let maxH = 260;

  milestones.forEach((m, colIdx) => {
    const tasks = byMilestone.get(m.milestoneId) ?? [];
    const cx = padX + colIdx * (colW + colGap);
    const containerH = Math.max(150, headerOffset + tasks.length * (nodeH + rowGap) + 8);
    maxH = Math.max(maxH, containerH + padY * 2);

    const doneCount = tasks.filter((t) => t.status === "done").length;
    containers.push({
      id: `ms-${m.milestoneId}`,
      label: m.label,
      badge: `${doneCount}/${tasks.length}`,
      x: cx,
      y: padY,
      w: colW,
      h: containerH,
      level: 1,
      targetId: m.targetId,
    });

    tasks.forEach((task, rowIdx) => {
      nodes.push({
        id: task.taskId,
        label: task.title,
        sublabel: `${task.taskId}${task.owner ? ` · ${task.owner}` : ""}`,
        x: cx + (colW - nodeW) / 2,
        y: padY + headerOffset + rowIdx * (nodeH + rowGap),
        w: nodeW,
        h: nodeH,
        targetId: task.targetId,
        status: task.status,
        level: 2,
        chips: [task.status, ...(task.domain ? [task.domain] : [])],
        stageIndex: colIdx,
      });
    });
  });

  const taskIds = new Set(graph.tasks.map((t) => t.taskId));
  const edges: FigureEdge[] = [];
  for (const task of graph.tasks) {
    for (const dep of task.dependsOn) {
      if (!taskIds.has(dep)) continue;
      edges.push({
        id: `dag-${dep}-to-${task.taskId}`,
        from: dep,
        to: task.taskId,
        strokeClass: task.status === "blocked" ? "wb-edge-cmd" : "wb-edge-data",
      });
    }
  }

  const totalW = Math.max(620, padX * 2 + milestones.length * colW + Math.max(0, milestones.length - 1) * colGap);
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
