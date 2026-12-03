/**
 * Stage & Inspector Component Renderers.
 *
 * Implements: Provenance Stamp, Overview Summary, Decision Gate Card,
 * Spec & Code Parity Panel (with VS Code Light+/Dark+ tokenizer + live params),
 * Asset Specimen Grid (3-tier + multi-runtime + ground switcher + Harvest Gap),
 * Task & Coverage Graph (DAG + keyboard delivery matrix + task spec viewer),
 * Evidence & Ledger Table (facets + search + sort + strict status semantics),
 * Ontology Table, Review Verdicts, Prose Blocks, and Docked Inspector Drawer.
 */

import { statusClass, statusToTone, type WorkbenchStore } from "./state";
import {
  buildTaskDagSpec,
  createInteractiveFigureStage,
  type FigureStageHandle,
} from "./svg-diagram";
import type {
  CodeLanguage,
  DecisionGateSpec,
  LedgerRow,
  LedgerTableSpec,
  OntologyRowSpec,
  PageData,
  ParityPanelSpec,
  ProseBlockSpec,
  ProvenanceInfo,
  ReviewVerdictSpec,
  RevisionData,
  SpecimenGround,
  SpecimenGridSpec,
  TargetRecord,
  TaskGraphSpec,
  TaskNodeSpec,
} from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderInlineCode(text: string): string {
  const escaped = escapeHtml(text);
  return escaped.replace(/`([^`\n]+)`/g, '<code class="wb-inline-code">$1</code>');
}

export function elRich<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string | undefined,
  text: string
): HTMLElementTagNameMap[K] {
  const node = el(tag, className);
  if (text.includes("`")) {
    node.innerHTML = renderInlineCode(text);
  } else {
    node.textContent = text;
  }
  return node;
}

export function renderIcon(name: string, kind: "ui" | "brand" = "ui", size = 16): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute(
    "class",
    kind === "brand" ? "wb-icon wb-brand-icon" : "wb-icon wb-ui-icon"
  );
  const use = document.createElementNS(SVG_NS, "use");
  const href = name.startsWith("#")
    ? name
    : kind === "brand"
      ? `#brand-${name}`
      : `#wb-ico-${name}`;
  use.setAttribute("href", href);
  svg.appendChild(use);
  return svg;
}

export function formatSourceAnchor(path?: string, line?: number): string {
  if (!path) return "";
  return line !== undefined ? `${path}:${line}` : path;
}

/* ── Provenance Stamp ────────────────────────────────────────────────────── */

export function renderProvenanceStamp(
  info?: ProvenanceInfo,
  fallbackLabel?: string
): HTMLElement {
  const wrap = el("span", "wb-provenance");
  const unverifiedTooltip = "Unverified provenance (no launcher attestation)";

  if (!info) {
    wrap.classList.add("is-unverified");
    wrap.setAttribute("data-provenance-verified", "false");
    wrap.title = unverifiedTooltip;
    wrap.appendChild(el("span", "wb-provenance-dot"));
    const labelText = fallbackLabel ?? "provenance: unverified";
    wrap.appendChild(el("span", "wb-provenance-text", labelText));
    if (labelText !== "provenance: unverified") {
      wrap.appendChild(el("span", "wb-provenance-flag", "provenance: unverified"));
    }
    return wrap;
  }

  const verified = info.verified === true;
  wrap.classList.add(verified ? "is-verified" : "is-unverified");
  wrap.setAttribute("data-provenance-verified", verified ? "true" : "false");
  wrap.title = verified
    ? "Launcher-verified provenance"
    : info.note ?? unverifiedTooltip;

  const parts: string[] = [];
  if (info.label) parts.push(info.label);
  if (info.runtime) parts.push(info.runtime);
  if (info.model) parts.push(info.model);
  if (info.effort) parts.push(`effort:${info.effort}`);
  if (info.rev) parts.push(info.rev);
  if (info.commit) parts.push(`@${info.commit.slice(0, 8)}`);
  if (info.date) parts.push(info.date);

  const summaryText =
    parts.length > 0
      ? parts.join(" · ")
      : (fallbackLabel ?? (verified ? "provenance: verified" : "provenance: unverified"));

  wrap.appendChild(el("span", "wb-provenance-dot"));
  wrap.appendChild(el("span", "wb-provenance-text", summaryText));
  if (!verified && summaryText !== "provenance: unverified") {
    wrap.appendChild(el("span", "wb-provenance-flag", "provenance: unverified"));
  }
  return wrap;
}

/* ── VS Code Light+/Dark+ Deterministic Syntax Highlighter ───────────────── */

interface TokenSpan {
  cls?: string;
  text: string;
}

const KEYWORDS_BY_LANG: Record<CodeLanguage, Set<string>> = {
  typescript: new Set([
    "import", "export", "from", "type", "interface", "const", "let", "var",
    "function", "return", "if", "else", "for", "of", "in", "while", "switch",
    "case", "break", "default", "class", "extends", "implements", "new",
    "async", "await", "try", "catch", "throw", "readonly", "public", "private",
    "protected", "true", "false", "null", "undefined", "as", "typeof", "keyof",
  ]),
  python: new Set([
    "import", "from", "def", "class", "return", "if", "elif", "else", "for",
    "in", "while", "with", "as", "try", "except", "finally", "raise", "yield",
    "pass", "break", "continue", "and", "or", "not", "is", "None", "True",
    "False", "async", "await", "lambda", "assert",
  ]),
  json: new Set(["true", "false", "null"]),
  css: new Set(["@media", "@import", "@font-face", "@layer", "@keyframes", "from", "to", "important"]),
  html: new Set(["DOCTYPE", "html"]),
  sql: new Set([
    "SELECT", "FROM", "WHERE", "JOIN", "LEFT", "RIGHT", "INNER", "ON", "GROUP",
    "BY", "ORDER", "LIMIT", "AS", "WITH", "AND", "OR", "NOT", "IN", "IS", "NULL",
    "CASE", "WHEN", "THEN", "ELSE", "END", "COUNT", "SUM", "AVG", "CREATE", "TABLE",
  ]),
  markdown: new Set([]),
};

function tokenizeLine(line: string, lang: CodeLanguage): TokenSpan[] {
  if (lang === "markdown") {
    if (/^\s*#{1,6}\s/.test(line)) return [{ cls: "wb-tok-kw", text: line }];
    if (/^\s*[-*+]\s/.test(line)) return [{ cls: "wb-tok-prop", text: line }];
    return [{ text: line }];
  }

  const tokens: TokenSpan[] = [];
  const keywords = KEYWORDS_BY_LANG[lang];
  const pattern =
    lang === "python"
      ? /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gm
      : lang === "sql"
        ? /(--.*$)|('(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gm
        : lang === "html"
          ? /(<!--[\s\S]*?-->)|(<\/?[A-Za-z][A-Za-z0-9-]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b[A-Za-z_:][A-Za-z0-9_:-]*(?==))/gm
          : /(\/\/.*$|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?(?:px|rem|em|%|ms|s)?\b)|(@[a-z-]+|--[a-zA-Z0-9-]+|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/gm;

  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ text: line.slice(lastIdx, match.index) });
    }
    const full = match[0];
    if (match[1]) {
      tokens.push({ cls: "wb-tok-com", text: full });
    } else if (lang === "html" && match[2]) {
      tokens.push({ cls: "wb-tok-tag", text: full });
    } else if (lang === "html" && match[3]) {
      tokens.push({ cls: "wb-tok-str", text: full });
    } else if (lang === "html" && match[4]) {
      tokens.push({ cls: "wb-tok-attr", text: full });
    } else if (match[2]) {
      const rest = line.slice(match.index + full.length);
      if (lang === "json" && /^\s*:/.test(rest)) {
        tokens.push({ cls: "wb-tok-prop", text: full });
      } else {
        tokens.push({ cls: "wb-tok-str", text: full });
      }
    } else if (match[3]) {
      tokens.push({ cls: "wb-tok-num", text: full });
    } else if (match[4]) {
      const word = match[4];
      const lookup = lang === "sql" ? word.toUpperCase() : word;
      if (keywords.has(lookup)) {
        tokens.push({ cls: "wb-tok-kw", text: word });
      } else if (word.startsWith("--")) {
        tokens.push({ cls: "wb-tok-prop", text: word });
      } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word) && lang !== "sql") {
        tokens.push({ cls: "wb-tok-type", text: word });
      } else if (line[match.index + full.length] === "(") {
        tokens.push({ cls: "wb-tok-fn", text: word });
      } else {
        tokens.push({ text: word });
      }
    } else {
      tokens.push({ text: full });
    }
    lastIdx = match.index + full.length;
  }

  if (lastIdx < line.length) {
    tokens.push({ text: line.slice(lastIdx) });
  }
  return tokens;
}

export function renderCodePane(
  code: string,
  language: CodeLanguage,
  options?: { title?: string; sourcePath?: string; sourceLine?: number; startLine?: number }
): HTMLElement {
  const pane = el("div", "wb-code-pane");
  if (options?.title || options?.sourcePath) {
    const header = el("div", "wb-code-header");
    header.appendChild(
      el("span", "wb-code-title", options.title ?? formatSourceAnchor(options.sourcePath, options.sourceLine))
    );
    header.appendChild(el("span", "wb-badge wb-status-neutral", language));
    pane.appendChild(header);
  }

  const pre = el("pre", "wb-code-pre");
  const codeEl = el("code", `wb-code-body lang-${language}`);
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  const baseLine = options?.startLine ?? options?.sourceLine ?? 1;

  lines.forEach((line, idx) => {
    const row = el("div", "wb-code-line");
    const num = el("span", "wb-code-line-num wb-tabular", String(baseLine + idx));
    const content = el("span", "wb-code-line-text");
    const spans = tokenizeLine(line, language);
    if (spans.length === 0) {
      content.textContent = " ";
    } else {
      for (const sp of spans) {
        if (sp.cls) {
          content.appendChild(el("span", sp.cls, sp.text));
        } else {
          content.appendChild(document.createTextNode(sp.text));
        }
      }
    }
    row.append(num, content);
    codeEl.appendChild(row);
  });

  pre.appendChild(codeEl);
  pane.appendChild(pre);
  return pane;
}

/* ── Overview Summary ────────────────────────────────────────────────────── */

const VERIFICATION_SUMMARY_RE =
  /\b(verif(?:ication|ied|y)?|checks?|tests?|testing|tiers?|reviews?|verdicts?|passed|pass\s+rate|qa|audit)\b/i;

export function isRevisionVerificationStale(revision: RevisionData): boolean {
  const revCommit = revision.commit?.trim() ?? "";
  if (!revCommit) return true;

  for (const page of revision.pages) {
    for (const section of page.sections) {
      if (section.kind === "ledger" && section.ledger.variant === "verification") {
        const ledger = section.ledger;
        const ledgerCommit = ledger.subjectCommit?.trim() ?? "";
        if (ledger.stale === true || (ledgerCommit && ledgerCommit !== revCommit)) {
          return true;
        }
        for (const row of ledger.rows) {
          const rowCommit = row.commit?.trim() ?? "";
          if (
            row.stale === true ||
            row.status === "stale-needs-rerun" ||
            (rowCommit && rowCommit !== revCommit)
          ) {
            return true;
          }
        }
      } else if (section.kind === "review-verdicts") {
        const secCommit = section.subjectCommit?.trim() ?? "";
        if (secCommit && secCommit !== revCommit) {
          return true;
        }
        for (const verdict of section.verdicts) {
          const vCommit = verdict.subjectCommit?.trim() ?? "";
          if (
            verdict.stale === true ||
            verdict.verdict === "stale-needs-rerun" ||
            (vCommit && vCommit !== revCommit)
          ) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

export function renderOverviewSummary(
  revision: RevisionData,
  store: WorkbenchStore
): HTMLElement {
  const wrap = el("div", "wb-overview-grid");
  const summary = revision.summary;
  const verificationStale = isRevisionVerificationStale(revision);
  const verificationPageIds = new Set(
    revision.pages.filter((p) => p.kind === "verification").map((p) => p.pageId)
  );
  const referencesVerification = (fields: {
    id?: string;
    label?: string;
    value?: string;
    note?: string;
    summary?: string;
    pageId?: string;
    targetId?: string;
  }): boolean => {
    if (fields.pageId && (fields.pageId === "verification" || verificationPageIds.has(fields.pageId))) {
      return true;
    }
    if (fields.targetId) {
      const t = revision.targets[fields.targetId];
      if (
        t &&
        (t.pageId === "verification" ||
          verificationPageIds.has(t.pageId) ||
          t.kind === "check" ||
          t.kind === "verdict")
      ) {
        return true;
      }
    }
    const text = [fields.id, fields.label, fields.value, fields.note, fields.summary]
      .filter((s): s is string => Boolean(s))
      .join(" ");
    return VERIFICATION_SUMMARY_RE.test(text);
  };

  // 1. Pinned Original Goal (or explicit goal-unrecorded warning)
  const goalCard = el("div", "wb-card wb-goal-card");
  const goalHeader = el("div", "wb-card-header");
  goalHeader.appendChild(el("h3", "wb-card-title", "Pinned Original Goal"));
  if (summary.pinnedGoal && summary.pinnedGoal.trim().length > 0) {
    goalHeader.appendChild(
      el("span", `wb-badge ${statusClass(summary.goalStatus ?? "ok")}`, summary.goalStatus ?? "active")
    );
    goalCard.appendChild(goalHeader);
    goalCard.appendChild(elRich("p", "wb-goal-text", summary.pinnedGoal));
  } else {
    goalHeader.appendChild(el("span", "wb-badge wb-status-wait", "goal-unrecorded"));
    goalCard.appendChild(goalHeader);
    goalCard.appendChild(
      el(
        "p",
        "wb-goal-warning",
        "Original Goal was not supplied in this snapshot. Provide an authoritative Goal record rather than inferring one."
      )
    );
  }
  wrap.appendChild(goalCard);

  // 2. Highlights strip
  if (summary.highlights && summary.highlights.length > 0) {
    const strip = el("div", "wb-metrics-strip");
    for (const h of summary.highlights) {
      const staleCard = verificationStale && referencesVerification(h);
      const toneClass = statusClass(staleCard ? "stale-needs-rerun" : h.tone);
      const item = el("button", `wb-card wb-metric-card ${toneClass}`);
      item.type = "button";
      if (h.targetId) item.setAttribute("data-wb-target", h.targetId);
      if (staleCard) item.setAttribute("data-wb-stale", "true");
      item.appendChild(el("span", "wb-metric-label", h.label));
      item.appendChild(
        el(
          "span",
          "wb-metric-value wb-tabular",
          staleCard ? "stale-needs-rerun" : h.value
        )
      );
      if (staleCard) {
        item.appendChild(
          el("span", "wb-metric-note", "Stale · commit mismatch — rerun required")
        );
      } else if (h.note) {
        item.appendChild(el("span", "wb-metric-note", h.note));
      }
      item.addEventListener("click", () => {
        if (h.targetId) store.selectTarget(h.targetId);
        else if (h.pageId) store.navigatePage(h.pageId);
      });
      strip.appendChild(item);
    }
    wrap.appendChild(strip);
  }

  // 3. Delta since previous revision
  if (summary.delta && summary.delta.length > 0) {
    const deltaCard = el("div", "wb-card wb-delta-card");
    const dh = el("div", "wb-card-header");
    dh.appendChild(
      el(
        "h3",
        "wb-card-title",
        summary.deltaSinceRev ? `Delta Since ${summary.deltaSinceRev}` : "Revision Delta"
      )
    );
    dh.appendChild(el("span", "wb-badge wb-status-neutral wb-tabular", `${summary.delta.length} changes`));
    deltaCard.appendChild(dh);

    const list = el("ul", "wb-delta-list");
    for (const item of summary.delta) {
      const li = el("li", "wb-delta-item");
      if (item.targetId) li.setAttribute("data-wb-target", item.targetId);
      const badge = el("span", `wb-badge ${statusClass(item.kind ?? "neutral")}`, item.kind ?? "changed");
      const body = el("div", "wb-delta-body");
      body.appendChild(elRich("strong", "wb-delta-title", item.title));
      body.appendChild(elRich("span", "wb-delta-detail", item.detail));
      li.append(badge, body);
      if (item.targetId || item.pageId) {
        const jump = el("button", "wb-btn wb-btn-ghost", "Inspect");
        jump.type = "button";
        jump.addEventListener("click", () => {
          if (item.targetId) store.selectTarget(item.targetId);
          else if (item.pageId) store.navigatePage(item.pageId);
        });
        li.appendChild(jump);
      }
      list.appendChild(li);
    }
    deltaCard.appendChild(list);
    wrap.appendChild(deltaCard);
  }

  // 4. Readiness across products/domains
  if (summary.readiness && summary.readiness.length > 0) {
    const readyCard = el("div", "wb-card wb-readiness-card");
    const rh = el("div", "wb-card-header");
    rh.appendChild(el("h3", "wb-card-title", "Product Readiness"));
    readyCard.appendChild(rh);

    const grid = el("div", "wb-readiness-grid");
    for (const r of summary.readiness) {
      const pct = r.totalCount > 0 ? Math.round((r.readyCount / r.totalCount) * 100) : 0;
      const staleReadiness = verificationStale && referencesVerification(r);
      const effectiveStatus = staleReadiness ? "stale-needs-rerun" : r.status;
      const tile = el("div", `wb-readiness-item ${statusClass(effectiveStatus)}`);
      if (r.targetId) tile.setAttribute("data-wb-target", r.targetId);
      if (staleReadiness) tile.setAttribute("data-wb-stale", "true");
      const top = el("div", "wb-readiness-top");
      top.appendChild(el("span", "wb-readiness-label", r.label));
      top.appendChild(
        el(
          "span",
          `wb-badge ${statusClass(effectiveStatus)} wb-tabular`,
          staleReadiness ? "stale-needs-rerun" : `${r.readyCount}/${r.totalCount} (${pct}%)`
        )
      );
      const bar = el("div", "wb-progress-track");
      const fill = el("div", `wb-progress-fill ${statusClass(effectiveStatus)}`);
      fill.style.width = `${pct}%`;
      bar.appendChild(fill);
      tile.append(top, bar);
      if (staleReadiness) {
        tile.appendChild(
          el("p", "wb-readiness-summary", "Stale · commit mismatch — rerun required")
        );
      } else if (r.summary) {
        tile.appendChild(elRich("p", "wb-readiness-summary", r.summary));
      }
      if (r.pageId || r.targetId) {
        tile.style.cursor = "pointer";
        tile.addEventListener("click", () => {
          if (r.targetId) store.selectTarget(r.targetId);
          else if (r.pageId) store.navigatePage(r.pageId);
        });
      }
      grid.appendChild(tile);
    }
    readyCard.appendChild(grid);
    wrap.appendChild(readyCard);
  }

  // 5. Auto-aggregated Pending Decision Gates & Blockers jump panel
  const openGates: Array<{ pageId: string; gate: DecisionGateSpec }> = [];
  const blockers: Array<{ pageId: string; row: LedgerRow }> = [];
  for (const page of revision.pages) {
    for (const section of page.sections) {
      if (section.kind === "decision-gate" && section.gate.disposition === "open") {
        openGates.push({ pageId: page.pageId, gate: section.gate });
      }
      if (section.kind === "ledger" && section.ledger.variant === "issues") {
        for (const row of section.ledger.rows) {
          if (row.bucket === "blocker" || row.severity === "blocker") {
            blockers.push({ pageId: page.pageId, row });
          }
        }
      }
    }
  }

  if (openGates.length > 0 || blockers.length > 0) {
    const jumpRow = el("div", "wb-overview-jumps");
    if (openGates.length > 0) {
      const card = el("div", "wb-card");
      const h = el("div", "wb-card-header");
      h.appendChild(el("h3", "wb-card-title", "Open Decision Gates"));
      h.appendChild(el("span", "wb-badge wb-status-wait wb-tabular", String(openGates.length)));
      card.appendChild(h);
      const ul = el("ul", "wb-jump-list");
      for (const { gate } of openGates) {
        const li = el("li", "wb-jump-item");
        const btn = el("button", "wb-jump-btn", gate.title);
        btn.type = "button";
        btn.addEventListener("click", () => store.selectTarget(gate.targetId));
        li.appendChild(btn);
        ul.appendChild(li);
      }
      card.appendChild(ul);
      jumpRow.appendChild(card);
    }
    if (blockers.length > 0) {
      const card = el("div", "wb-card");
      const h = el("div", "wb-card-header");
      h.appendChild(el("h3", "wb-card-title", "Active Blockers"));
      h.appendChild(el("span", "wb-badge wb-status-stop wb-tabular", String(blockers.length)));
      card.appendChild(h);
      const ul = el("ul", "wb-jump-list");
      for (const { row } of blockers.slice(0, 8)) {
        const li = el("li", "wb-jump-item");
        const btn = el("button", "wb-jump-btn", `${row.rowId} · ${row.title}`);
        btn.type = "button";
        btn.addEventListener("click", () => store.selectTarget(row.targetId));
        li.appendChild(btn);
        ul.appendChild(li);
      }
      card.appendChild(ul);
      jumpRow.appendChild(card);
    }
    wrap.appendChild(jumpRow);
  }

  return wrap;
}

/* ── Decision Gate Card ──────────────────────────────────────────────────── */

export function renderDecisionGateCard(
  gate: DecisionGateSpec,
  store: WorkbenchStore
): HTMLElement {
  const card = el("article", "wb-card wb-decision-card");
  card.setAttribute("data-wb-target", gate.targetId);

  const header = el("div", "wb-card-header");
  const titleWrap = el("div", "wb-decision-title-wrap");
  titleWrap.appendChild(el("h3", "wb-card-title", gate.title));
  titleWrap.appendChild(
    el("span", `wb-badge ${statusClass(gate.disposition)}`, gate.disposition)
  );
  header.appendChild(titleWrap);

  const inspectBtn = el("button", "wb-btn wb-btn-ghost", "Inspect Gate");
  inspectBtn.type = "button";
  inspectBtn.addEventListener("click", () => store.selectTarget(gate.targetId));
  header.appendChild(inspectBtn);
  card.appendChild(header);

  card.appendChild(elRich("p", "wb-decision-prompt", gate.prompt));

  const note = el(
    "p",
    "wb-decision-disclaimer",
    "Exploratory review view: selecting or commenting on an option drafts feedback and is not binding approval."
  );
  card.appendChild(note);

  const optionsGrid = el("div", "wb-decision-options");
  for (const opt of gate.options) {
    const isRec = opt.recommended || opt.optionId === gate.recommendedOptionId;
    const col = el("div", `wb-decision-option${isRec ? " is-recommended" : ""}`);
    if (opt.targetId) col.setAttribute("data-wb-target", opt.targetId);

    const optHeader = el("div", "wb-decision-option-header");
    optHeader.appendChild(el("h4", "wb-decision-option-title", opt.label));
    if (isRec) {
      optHeader.appendChild(el("span", "wb-badge wb-status-ok", "Recommended"));
    }
    col.appendChild(optHeader);
    col.appendChild(elRich("p", "wb-decision-option-summary", opt.summary));

    // Visual / schema / code / metrics preview slot
    if (opt.previewCode) {
      col.appendChild(
        renderCodePane(opt.previewCode, opt.previewLanguage ?? "json")
      );
    } else if (opt.previewSvg) {
      const preview = el("div", "wb-decision-svg-preview");
      preview.innerHTML = opt.previewSvg;
      col.appendChild(preview);
    } else if (opt.previewMetrics && opt.previewMetrics.length > 0) {
      const mGrid = el("dl", "wb-decision-metrics");
      for (const m of opt.previewMetrics) {
        const pair = el("div", "wb-decision-metric-pair");
        pair.append(el("dt", "", m.label), el("dd", "wb-tabular", m.value));
        mGrid.appendChild(pair);
      }
      col.appendChild(mGrid);
    }

    const trade = el("div", "wb-decision-tradeoffs");
    const prosBox = el("div", "wb-tradeoff-col");
    prosBox.appendChild(el("span", "wb-tradeoff-heading wb-status-ok", "Pros"));
    const prosUl = el("ul", "wb-tradeoff-list");
    for (const p of opt.pros) prosUl.appendChild(elRich("li", "", p));
    prosBox.appendChild(prosUl);

    const consBox = el("div", "wb-tradeoff-col");
    consBox.appendChild(el("span", "wb-tradeoff-heading wb-status-stop", "Cons"));
    const consUl = el("ul", "wb-tradeoff-list");
    for (const c of opt.cons) consUl.appendChild(elRich("li", "", c));
    consBox.appendChild(consUl);

    trade.append(prosBox, consBox);
    col.appendChild(trade);

    const actions = el("div", "wb-decision-option-actions");
    const commentBtn = el("button", "wb-btn wb-btn-ghost", "Comment on option");
    commentBtn.type = "button";
    commentBtn.addEventListener("click", () => {
      store.openFeedbackForTarget(
        opt.targetId ?? gate.targetId,
        "approve-candidate",
        `${gate.title} — ${opt.label}`,
        `Regarding ${opt.label}: `
      );
    });
    actions.appendChild(commentBtn);
    col.appendChild(actions);
    optionsGrid.appendChild(col);
  }
  card.appendChild(optionsGrid);

  if (gate.reversalEvidence) {
    const rev = el("div", "wb-decision-reversal");
    rev.appendChild(el("strong", "", "Reversal evidence: "));
    rev.appendChild(elRich("span", "", gate.reversalEvidence));
    card.appendChild(rev);
  }

  if (gate.stances && gate.stances.length > 0) {
    const stancesBox = el("div", "wb-decision-stances");
    stancesBox.appendChild(el("h4", "wb-subheading", "Participant Stances"));
    const list = el("div", "wb-stances-list");
    for (const st of gate.stances) {
      const row = el("div", "wb-stance-row");
      const head = el("div", "wb-stance-head");
      head.appendChild(el("strong", "", st.participant));
      if (st.role) head.appendChild(el("span", "wb-chip", st.role));
      if (st.prefersOptionId) {
        const matched = gate.options.find((o) => o.optionId === st.prefersOptionId);
        head.appendChild(
          el("span", "wb-badge wb-status-neutral", `prefers ${matched?.label ?? st.prefersOptionId}`)
        );
      }
      if (st.provenance) head.appendChild(renderProvenanceStamp(st.provenance));
      row.append(head, elRich("p", "wb-stance-note", st.note));
      list.appendChild(row);
    }
    stancesBox.appendChild(list);
    card.appendChild(stancesBox);
  }

  return card;
}

/* ── Spec & Code Parity Panel ────────────────────────────────────────────── */

function renderLivePreviewSvg(
  kind: ParityPanelSpec["previewKind"],
  values: Record<string, number | boolean | string>
): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 360 210");
  svg.setAttribute("width", "100%");
  svg.setAttribute("class", "wb-parity-svg");

  const num = (key: string, fallback: number): number => {
    const v = values[key];
    return typeof v === "number" ? v : fallback;
  };
  const bool = (key: string, fallback: boolean): boolean => {
    const v = values[key];
    return typeof v === "boolean" ? v : fallback;
  };
  const str = (key: string, fallback: string): string => {
    const v = values[key];
    return typeof v === "string" ? v : fallback;
  };

  if (kind === "bar-chart") {
    const gap = num("barGap", num("gap", 12));
    const radius = num("radius", 6);
    const showLabels = bool("showLabels", true);
    const scale = num("scale", 1);
    const bars = [
      { label: "A", val: 0.72 },
      { label: "B", val: 0.92 },
      { label: "C", val: 0.54 },
      { label: "D", val: 0.84 },
    ];
    const plotW = 300;
    const barW = Math.max(16, (plotW - gap * (bars.length - 1)) / bars.length);
    bars.forEach((b, idx) => {
      const bh = Math.max(16, Math.min(148, b.val * 135 * scale));
      const x = 30 + idx * (barW + gap);
      const y = 175 - bh;
      const r = document.createElementNS(SVG_NS, "rect");
      r.setAttribute("x", String(x));
      r.setAttribute("y", String(y));
      r.setAttribute("width", String(barW));
      r.setAttribute("height", String(bh));
      r.setAttribute("rx", String(radius));
      r.setAttribute("class", idx === 1 ? "wb-parity-accent-bar" : "wb-parity-bar");
      svg.appendChild(r);
      if (showLabels) {
        const t = document.createElementNS(SVG_NS, "text");
        t.setAttribute("x", String(x + barW / 2));
        t.setAttribute("y", "194");
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("class", "wb-node-sublabel");
        t.textContent = `${b.label} (${Math.round(b.val * 100)})`;
        svg.appendChild(t);
      }
    });
    return svg;
  }

  if (kind === "token-swatch") {
    const radius = num("radius", 10);
    const borderW = num("borderWidth", 1);
    const tone = str("tone", "focal");
    const swatches = [
      { x: 24, label: "Canvas", cls: "wb-el-1" },
      { x: 132, label: "Surface", cls: "wb-el-2" },
      { x: 240, label: `Accent (${tone})`, cls: "wb-parity-accent-bar" },
    ];
    for (const s of swatches) {
      const r = document.createElementNS(SVG_NS, "rect");
      r.setAttribute("x", String(s.x));
      r.setAttribute("y", "36");
      r.setAttribute("width", "96");
      r.setAttribute("height", "112");
      r.setAttribute("rx", String(radius));
      r.setAttribute("stroke-width", String(borderW));
      r.setAttribute("class", `wb-node-rect ${s.cls}`);
      svg.appendChild(r);
      const t = document.createElementNS(SVG_NS, "text");
      t.setAttribute("x", String(s.x + 48));
      t.setAttribute("y", "170");
      t.setAttribute("text-anchor", "middle");
      t.setAttribute("class", "wb-node-label");
      t.textContent = s.label;
      svg.appendChild(t);
    }
    return svg;
  }

  // Default: svg-card / layout-box live preview reacting to padding, radius, elevation, stroke, grid, label
  const radius = num("radius", 12);
  const pad = num("padding", 16);
  const strokeW = num("strokeWidth", 1.5);
  const showGrid = bool("showGrid", true);
  const dense = bool("compact", false);
  const variant = str("variant", "standard");

  if (showGrid) {
    for (let gx = 20; gx < 360; gx += 20) {
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", String(gx));
      line.setAttribute("y1", "0");
      line.setAttribute("x2", String(gx));
      line.setAttribute("y2", "210");
      line.setAttribute("class", "wb-parity-grid-line");
      svg.appendChild(line);
    }
  }

  const cardH = dense ? 116 : 154;
  const cardY = (210 - cardH) / 2;
  const outer = document.createElementNS(SVG_NS, "rect");
  outer.setAttribute("x", "30");
  outer.setAttribute("y", String(cardY));
  outer.setAttribute("width", "300");
  outer.setAttribute("height", String(cardH));
  outer.setAttribute("rx", String(radius));
  outer.setAttribute("stroke-width", String(strokeW));
  outer.setAttribute("class", "wb-node-rect wb-el-2");
  svg.appendChild(outer);

  const innerR = Math.max(2, radius - Math.round(pad / 3));
  const inner = document.createElementNS(SVG_NS, "rect");
  inner.setAttribute("x", String(30 + pad));
  inner.setAttribute("y", String(cardY + pad));
  inner.setAttribute("width", String(Math.max(80, 300 - pad * 2)));
  inner.setAttribute("height", String(Math.max(40, cardH - pad * 2)));
  inner.setAttribute("rx", String(innerR));
  inner.setAttribute("class", "wb-node-rect wb-el-3");
  svg.appendChild(inner);

  const label = document.createElementNS(SVG_NS, "text");
  label.setAttribute("x", String(30 + pad + 14));
  label.setAttribute("y", String(cardY + pad + 26));
  label.setAttribute("class", "wb-node-label");
  label.textContent = `mode=${variant} · r=${radius}px · pad=${pad}px`;
  svg.appendChild(label);

  const sub = document.createElementNS(SVG_NS, "text");
  sub.setAttribute("x", String(30 + pad + 14));
  sub.setAttribute("y", String(cardY + pad + 46));
  sub.setAttribute("class", "wb-node-sublabel");
  sub.textContent = `innerRadius=${innerR}px · stroke=${strokeW}px`;
  svg.appendChild(sub);

  return svg;
}

function interpolateTemplate(
  template: string,
  values: Record<string, number | boolean | string>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key: string) => {
    const val = values[key];
    return val === undefined ? `{{${key}}}` : String(val);
  });
}

export function renderSpecCodeParityPanel(
  parity: ParityPanelSpec,
  store: WorkbenchStore
): HTMLElement {
  const panel = el("section", "wb-card wb-parity-panel");
  if (parity.targetId) panel.setAttribute("data-wb-target", parity.targetId);

  const header = el("div", "wb-card-header");
  header.appendChild(el("h3", "wb-card-title", parity.title));

  const controlsRight = el("div", "wb-parity-mode-bar");
  const hasBeforeAfter = Boolean(parity.beforeCode && parity.afterCode);
  const hasProseDiff = Boolean(parity.beforeProse && parity.afterProse);
  let activeView: "after" | "before" | "prose" =
    parity.mode === "prose-diff" && hasProseDiff ? "prose" : "after";

  const paramState: Record<string, number | boolean | string> = {};
  for (const p of parity.parameters ?? []) {
    paramState[p.key] = p.value;
  }

  const split = el("div", "wb-parity-split");
  const visualPane = el("div", "wb-parity-visual");
  const codeSlot = el("div", "wb-parity-code-slot");
  split.append(visualPane, codeSlot);

  const renderParityContents = (): void => {
    visualPane.innerHTML = "";
    codeSlot.innerHTML = "";

    if (activeView === "prose" && hasProseDiff) {
      const diffGrid = el("div", "wb-prose-diff");
      const beforeCol = el("div", "wb-prose-diff-col is-before");
      beforeCol.appendChild(el("div", "wb-prose-diff-label", parity.beforeLabel ?? "Before"));
      beforeCol.appendChild(el("p", "", parity.beforeProse ?? ""));
      const afterCol = el("div", "wb-prose-diff-col is-after");
      afterCol.appendChild(el("div", "wb-prose-diff-label", parity.afterLabel ?? "After"));
      afterCol.appendChild(el("p", "", parity.afterProse ?? ""));
      diffGrid.append(beforeCol, afterCol);
      visualPane.appendChild(diffGrid);
    } else {
      const stageBox = el("div", "wb-parity-preview-box");
      if (hasBeforeAfter) {
        stageBox.appendChild(
          el(
            "span",
            `wb-badge ${activeView === "after" ? "wb-status-ok" : "wb-status-neutral"}`,
            activeView === "after"
              ? (parity.afterLabel ?? "After (Target)")
              : (parity.beforeLabel ?? "Before (Baseline)")
          )
        );
      }
      stageBox.appendChild(
        renderLivePreviewSvg(parity.previewKind ?? "svg-card", {
          ...paramState,
          variant: activeView === "before" ? "before" : String(paramState["variant"] ?? "after"),
        })
      );
      visualPane.appendChild(stageBox);

      if (parity.parameters && parity.parameters.length > 0) {
        const paramBar = el("div", "wb-parity-params");
        for (const p of parity.parameters) {
          const field = el("label", "wb-param-field");
          const top = el("span", "wb-param-label");
          top.textContent = p.label;
          const valBadge = el("span", "wb-param-val wb-tabular");
          const currentVal = paramState[p.key] ?? p.value;
          valBadge.textContent = `${currentVal}${p.unit ?? ""}`;
          top.appendChild(valBadge);
          field.appendChild(top);

          if (p.type === "range") {
            const input = document.createElement("input");
            input.type = "range";
            input.min = String(p.min ?? 0);
            input.max = String(p.max ?? 100);
            input.step = String(p.step ?? 1);
            input.value = String(currentVal);
            input.addEventListener("input", () => {
              paramState[p.key] = Number(input.value);
              renderParityContents();
            });
            field.appendChild(input);
          } else if (p.type === "toggle") {
            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = Boolean(currentVal);
            input.addEventListener("change", () => {
              paramState[p.key] = input.checked;
              renderParityContents();
            });
            field.appendChild(input);
          } else if (p.type === "select") {
            const select = document.createElement("select");
            for (const opt of p.options ?? []) {
              const o = document.createElement("option");
              o.value = opt.value;
              o.textContent = opt.label;
              o.selected = opt.value === String(currentVal);
              select.appendChild(o);
            }
            select.addEventListener("change", () => {
              paramState[p.key] = select.value;
              renderParityContents();
            });
            field.appendChild(select);
          }
          paramBar.appendChild(field);
        }
        visualPane.appendChild(paramBar);
      }
    }

    const rawCode =
      activeView === "before" && parity.beforeCode
        ? parity.beforeCode
        : parity.codeTemplate
          ? interpolateTemplate(parity.codeTemplate, paramState)
          : activeView === "after" && parity.afterCode
            ? parity.afterCode
            : (parity.code ?? "");

    codeSlot.appendChild(
      renderCodePane(rawCode, parity.language, {
        sourcePath: parity.sourcePath,
        sourceLine: parity.sourceLine,
      })
    );
  };

  if (hasBeforeAfter) {
    const btnBefore = el("button", "wb-btn wb-btn-ghost", parity.beforeLabel ?? "Before");
    btnBefore.type = "button";
    const btnAfter = el("button", "wb-btn wb-btn-primary", parity.afterLabel ?? "After");
    btnAfter.type = "button";
    const syncButtons = (): void => {
      btnBefore.className = activeView === "before" ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
      btnAfter.className = activeView === "after" ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
    };
    btnBefore.addEventListener("click", () => {
      activeView = "before";
      syncButtons();
      renderParityContents();
    });
    btnAfter.addEventListener("click", () => {
      activeView = "after";
      syncButtons();
      renderParityContents();
    });
    controlsRight.append(btnBefore, btnAfter);
  }

  if (hasProseDiff) {
    const btnProse = el("button", "wb-btn wb-btn-ghost", "Prose Diff");
    btnProse.type = "button";
    btnProse.addEventListener("click", () => {
      activeView = activeView === "prose" ? "after" : "prose";
      btnProse.className = activeView === "prose" ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
      renderParityContents();
    });
    controlsRight.appendChild(btnProse);
  }

  if (parity.targetId) {
    const inspectBtn = el("button", "wb-btn wb-btn-ghost", "Inspect");
    inspectBtn.type = "button";
    inspectBtn.addEventListener("click", () => store.selectTarget(parity.targetId!));
    controlsRight.appendChild(inspectBtn);
  }

  header.appendChild(controlsRight);
  panel.append(header, split);
  renderParityContents();
  return panel;
}

/* ── Asset Specimen Grid ─────────────────────────────────────────────────── */

export function renderAssetSpecimenGrid(
  grid: SpecimenGridSpec,
  store: WorkbenchStore
): HTMLElement {
  const root = el("section", "wb-card wb-specimen-grid");
  if (grid.targetId) root.setAttribute("data-wb-target", grid.targetId);

  let activeGround: SpecimenGround = grid.defaultGround ?? "light";
  let mode25D = false;
  let activeTab: string = grid.tiers[0]?.tierId ?? "runtime";

  const header = el("div", "wb-card-header");
  header.appendChild(el("h3", "wb-card-title", grid.title));

  const controls = el("div", "wb-specimen-controls");

  // Ground switcher (light | dark | checker)
  const groundGroup = el("div", "wb-segmented");
  const grounds: SpecimenGround[] = ["light", "dark", "checker"];
  const groundBtns = new Map<SpecimenGround, HTMLButtonElement>();
  for (const g of grounds) {
    const b = el("button", "wb-btn wb-btn-ghost", g);
    b.type = "button";
    b.addEventListener("click", () => {
      activeGround = g;
      syncGroundButtons();
      renderBody();
    });
    groundBtns.set(g, b);
    groundGroup.appendChild(b);
  }
  const syncGroundButtons = (): void => {
    for (const [g, btn] of groundBtns.entries()) {
      btn.className = g === activeGround ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
      btn.setAttribute("aria-pressed", String(g === activeGround));
    }
  };
  controls.appendChild(groundGroup);

  if (grid.supports25D) {
    const dimBtn = el("button", "wb-btn wb-btn-ghost", "2D / 2.5D");
    dimBtn.type = "button";
    dimBtn.addEventListener("click", () => {
      mode25D = !mode25D;
      dimBtn.className = mode25D ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
      dimBtn.textContent = mode25D ? "2.5D Active" : "2D / 2.5D";
      renderBody();
    });
    controls.appendChild(dimBtn);
  }

  header.appendChild(controls);
  root.appendChild(header);

  // Tier tabs + Multi-Runtime comparison tab
  const tabBar = el("div", "wb-facet-bar");
  const tabBtns = new Map<string, HTMLButtonElement>();

  const addTab = (id: string, label: string): void => {
    const btn = el("button", "wb-chip", label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      activeTab = id;
      syncTabs();
      renderBody();
    });
    tabBtns.set(id, btn);
    tabBar.appendChild(btn);
  };

  for (const tier of grid.tiers) {
    addTab(tier.tierId, `${tier.label} (${tier.items.length})`);
  }
  if (grid.runtimeComparisons && grid.runtimeComparisons.length > 0) {
    addTab("runtime", `Multi-Runtime Comparison (${grid.runtimeComparisons.length})`);
  }

  const syncTabs = (): void => {
    for (const [id, btn] of tabBtns.entries()) {
      btn.classList.toggle("is-active", id === activeTab);
      btn.setAttribute("aria-pressed", String(id === activeTab));
    }
  };

  root.appendChild(tabBar);
  const body = el("div", "wb-specimen-body");
  root.appendChild(body);

  const groundClass = (): string => `wb-ground-${activeGround}`;

  const renderBody = (): void => {
    body.innerHTML = "";
    if (activeTab === "runtime" && grid.runtimeComparisons) {
      for (const group of grid.runtimeComparisons) {
        const gWrap = el("div", "wb-runtime-group");
        gWrap.appendChild(el("h4", "wb-subheading", group.label));
        const row = el("div", "wb-runtime-grid");
        for (const variant of group.variants) {
          const card = el("div", "wb-card wb-specimen-card");
          if (variant.targetId) card.setAttribute("data-wb-target", variant.targetId);

          const top = el("div", "wb-specimen-card-head");
          top.appendChild(el("strong", "", variant.label));
          top.appendChild(el("span", "wb-badge wb-status-neutral", variant.runtime));
          card.appendChild(top);
          card.appendChild(renderProvenanceStamp(variant.provenance));

          const stage = el("div", `wb-specimen-stage ${groundClass()}`);
          if (variant.previewSvg) {
            stage.innerHTML = variant.previewSvg;
          } else if (variant.previewImage) {
            const img = document.createElement("img");
            img.src = variant.previewImage;
            img.alt = variant.label;
            stage.appendChild(img);
          } else {
            stage.appendChild(el("div", "wb-asset-unavailable", "asset-unavailable"));
          }
          card.appendChild(stage);

          if (variant.metrics && variant.metrics.length > 0) {
            const mRow = el("div", "wb-specimen-metrics");
            for (const m of variant.metrics) {
              mRow.appendChild(el("span", "wb-chip wb-tabular", `${m.label}: ${m.value}`));
            }
            card.appendChild(mRow);
          }
          if (variant.notes) card.appendChild(elRich("p", "wb-specimen-note", variant.notes));

          const foot = el("div", "wb-specimen-foot");
          const harvestBtn = el("button", "wb-btn wb-btn-ghost", "Harvest Gap");
          harvestBtn.type = "button";
          harvestBtn.addEventListener("click", () => {
            store.openFeedbackForTarget(
              variant.targetId ?? grid.targetId ?? group.groupId,
              "harvest-gap",
              `${group.label} · ${variant.label} (${variant.runtime})`,
              `Harvested visual/implementation gap from ${variant.runtime} specimen "${variant.label}": `
            );
          });
          foot.appendChild(harvestBtn);
          card.appendChild(foot);
          row.appendChild(card);
        }
        gWrap.appendChild(row);
        body.appendChild(gWrap);
      }
      return;
    }

    const tier = grid.tiers.find((t) => t.tierId === activeTab) ?? grid.tiers[0];
    if (!tier) return;
    if (tier.description) {
      body.appendChild(elRich("p", "wb-specimen-tier-desc", tier.description));
    }

    const itemsGrid = el("div", "wb-specimen-cards");
    for (const item of tier.items) {
      const card = el("div", "wb-card wb-specimen-card");
      card.setAttribute("data-wb-target", item.targetId);

      const top = el("div", "wb-specimen-card-head");
      top.appendChild(el("strong", "", item.title));
      if (item.status) {
        top.appendChild(el("span", `wb-badge ${statusClass(item.status)}`, item.status));
      }
      card.appendChild(top);

      if (item.provenance) {
        card.appendChild(renderProvenanceStamp(item.provenance));
      }

      const stage = el("div", `wb-specimen-stage ${groundClass()}${mode25D ? " is-25d" : ""}`);
      if (item.missingAssetReason) {
        const miss = el("div", "wb-asset-unavailable");
        miss.appendChild(el("strong", "", "asset-unavailable"));
        miss.appendChild(el("span", "", item.missingAssetReason));
        if (item.sourcePath) miss.appendChild(el("code", "", item.sourcePath));
        stage.appendChild(miss);
      } else if (mode25D && item.preview25DSvg) {
        stage.innerHTML = item.preview25DSvg;
      } else if (item.previewSvg) {
        stage.innerHTML = item.previewSvg;
      } else if (item.previewImage) {
        const img = document.createElement("img");
        img.src = item.previewImage;
        img.alt = item.title;
        stage.appendChild(img);
      } else if (item.brandIcon) {
        stage.appendChild(renderIcon(item.brandIcon, "brand", 44));
      } else {
        stage.appendChild(
          el("div", "wb-asset-unavailable", `asset-unavailable (${item.sourcePath ?? item.itemId})`)
        );
      }
      card.appendChild(stage);

      if (item.tags && item.tags.length > 0) {
        const tagRow = el("div", "wb-specimen-tags");
        for (const t of item.tags) tagRow.appendChild(el("span", "wb-chip", t));
        card.appendChild(tagRow);
      }

      const foot = el("div", "wb-specimen-foot");
      const inspectBtn = el("button", "wb-btn wb-btn-ghost", "Inspect");
      inspectBtn.type = "button";
      inspectBtn.addEventListener("click", () => store.selectTarget(item.targetId));

      const harvestBtn = el("button", "wb-btn wb-btn-ghost", "Harvest Gap");
      harvestBtn.type = "button";
      harvestBtn.addEventListener("click", () => {
        store.openFeedbackForTarget(
          item.targetId,
          "harvest-gap",
          `${tier.label} · ${item.title}`,
          `Harvested concept-vs-build gap on "${item.title}": `
        );
      });
      foot.append(inspectBtn, harvestBtn);
      card.appendChild(foot);
      itemsGrid.appendChild(card);
    }
    body.appendChild(itemsGrid);
  };

  syncGroundButtons();
  syncTabs();
  renderBody();
  return root;
}

/* ── Task & Coverage Graph ───────────────────────────────────────────────── */

export interface TaskGraphHandle {
  element: HTMLElement;
  setSelectedTarget: (targetId: string | null) => void;
  destroy: () => void;
}

export function renderTaskCoverageGraph(
  graph: TaskGraphSpec,
  page: PageData,
  store: WorkbenchStore
): TaskGraphHandle {
  const root = el("section", "wb-card wb-dag-stage");
  if (graph.targetId) root.setAttribute("data-wb-target", graph.targetId);

  const planningMode = graph.planningMode ?? page.planningMode ?? "planned";

  // Graceful skipped-cowork mode: never fabricate tasks!
  if (planningMode === "skipped-cowork") {
    const header = el("div", "wb-card-header");
    header.appendChild(el("h3", "wb-card-title", graph.title));
    header.appendChild(el("span", "wb-badge wb-status-neutral", "planningMode: skipped-cowork"));
    root.appendChild(header);

    const contract = graph.topicContract ?? page.topicContract;
    const box = el("div", "wb-topic-contract");
    box.appendChild(
      el(
        "p",
        "wb-contract-banner",
        "Formal Planning was skipped for this direct Cowork request. Showing the recorded Topic Contract without fabricating tasks."
      )
    );
    if (contract) {
      if (contract.targetId) box.setAttribute("data-wb-target", contract.targetId);
      box.appendChild(el("h4", "wb-subheading", contract.title));
      box.appendChild(elRich("p", "", contract.summary));
      if (contract.scope && contract.scope.length > 0) {
        box.appendChild(el("strong", "", "Agreed Scope"));
        const ul = el("ul", "wb-tradeoff-list");
        for (const s of contract.scope) ul.appendChild(elRich("li", "", s));
        box.appendChild(ul);
      }
      if (contract.nonGoals && contract.nonGoals.length > 0) {
        box.appendChild(el("strong", "", "Out of Scope"));
        const ul = el("ul", "wb-tradeoff-list");
        for (const ng of contract.nonGoals) ul.appendChild(elRich("li", "", ng));
        box.appendChild(ul);
      }
    }
    root.appendChild(box);
    return {
      element: root,
      setSelectedTarget: () => {},
      destroy: () => {},
    };
  }

  // Goal progress bar + as-of provenance banner
  const doneCount =
    graph.goalProgress?.completed ?? graph.tasks.filter((t) => t.status === "done").length;
  const totalCount = graph.goalProgress?.total ?? graph.tasks.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const header = el("div", "wb-card-header");
  const titleSide = el("div", "wb-dag-header-left");
  titleSide.appendChild(el("h3", "wb-card-title", graph.title));
  titleSide.appendChild(
    el("span", "wb-badge wb-status-ok wb-tabular", `${doneCount} / ${totalCount} done (${pct}%)`)
  );
  header.appendChild(titleSide);
  if (graph.asOfCommit || graph.asOfAt || graph.provenance) {
    header.appendChild(
      renderProvenanceStamp(
        graph.provenance ?? {
          label: "as-of",
          commit: graph.asOfCommit,
          date: graph.asOfAt,
          verified: false,
        }
      )
    );
  }
  root.appendChild(header);

  const track = el("div", "wb-progress-track wb-dag-progress");
  const fill = el("div", "wb-progress-fill wb-status-ok");
  fill.style.width = `${pct}%`;
  track.appendChild(fill);
  root.appendChild(track);

  let selectedTaskId: string | null = graph.tasks[0]?.taskId ?? null;
  const taskByTarget = new Map<string, TaskNodeSpec>(graph.tasks.map((t) => [t.targetId, t]));
  const rowByTaskId = new Map<string, HTMLTableRowElement>();

  // 1. Interactive SVG DAG via svg-diagram.ts
  const dagSpec = buildTaskDagSpec(graph);
  const dagHandle: FigureStageHandle = createInteractiveFigureStage(dagSpec, {
    selectedTargetId: store.getState().selectedTargetId,
    onSelectTarget: (targetId) => {
      const task = taskByTarget.get(targetId);
      if (task) {
        selectedTaskId = task.taskId;
        renderTaskSpecDetail();
        syncMatrixHighlight();
      }
      store.selectTarget(targetId);
    },
  });
  root.appendChild(dagHandle.element);

  // 2. Synchronized keyboard-accessible delivery matrix + select-to-view Task Spec panel
  const lower = el("div", "wb-dag-lower");

  const tableWrap = el("div", "wb-table-scroll");
  const table = el("table", "wb-data-table wb-delivery-matrix");
  const thead = document.createElement("thead");
  const hrow = document.createElement("tr");
  for (const col of ["Task", "Milestone", "Status", "Depends On", "Owner", "Receipt"]) {
    hrow.appendChild(el("th", "", col));
  }
  thead.appendChild(hrow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  const msLabels = new Map(graph.milestones.map((m) => [m.milestoneId, m.label]));

  const selectTaskRow = (task: TaskNodeSpec, alsoInspect: boolean): void => {
    selectedTaskId = task.taskId;
    dagHandle.setSelectedTarget(task.targetId);
    syncMatrixHighlight();
    renderTaskSpecDetail();
    if (alsoInspect) {
      store.selectTarget(task.targetId);
    }
  };

  graph.tasks.forEach((task, idx) => {
    const tr = el("tr", "wb-matrix-row");
    tr.tabIndex = 0;
    tr.setAttribute("data-wb-target", task.targetId);
    tr.appendChild(el("td", "wb-matrix-title", `${task.taskId} · ${task.title}`));
    tr.appendChild(el("td", "", msLabels.get(task.milestoneId) ?? task.milestoneId));

    const statusTd = el("td");
    statusTd.appendChild(el("span", `wb-badge ${statusClass(task.status)}`, task.status));
    tr.appendChild(statusTd);

    tr.appendChild(
      el("td", "wb-mono-cell", task.dependsOn.length > 0 ? task.dependsOn.join(", ") : "—")
    );
    tr.appendChild(el("td", "", task.owner ?? "—"));
    tr.appendChild(
      el(
        "td",
        "wb-mono-cell",
        task.receiptCommit ? `@${task.receiptCommit.slice(0, 7)}` : "pending"
      )
    );

    tr.addEventListener("click", () => selectTaskRow(task, true));
    tr.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        selectTaskRow(task, true);
      } else if (ev.key === "ArrowDown" && idx + 1 < graph.tasks.length) {
        ev.preventDefault();
        const nextTask = graph.tasks[idx + 1]!;
        rowByTaskId.get(nextTask.taskId)?.focus();
        selectTaskRow(nextTask, false);
      } else if (ev.key === "ArrowUp" && idx > 0) {
        ev.preventDefault();
        const prevTask = graph.tasks[idx - 1]!;
        rowByTaskId.get(prevTask.taskId)?.focus();
        selectTaskRow(prevTask, false);
      }
    });

    rowByTaskId.set(task.taskId, tr);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  tableWrap.appendChild(table);

  const specDrawer = el("div", "wb-task-spec-panel");

  const syncMatrixHighlight = (): void => {
    for (const [tid, tr] of rowByTaskId.entries()) {
      tr.classList.toggle("is-selected", tid === selectedTaskId);
    }
  };

  const renderTaskSpecDetail = (): void => {
    specDrawer.innerHTML = "";
    const task = graph.tasks.find((t) => t.taskId === selectedTaskId);
    if (!task) {
      specDrawer.appendChild(
        el("p", "wb-empty-note", "Select a task in the DAG or delivery matrix to view its implementation spec.")
      );
      return;
    }

    const head = el("div", "wb-card-header");
    head.appendChild(el("h4", "wb-subheading", `${task.taskId} · ${task.title}`));
    head.appendChild(el("span", `wb-badge ${statusClass(task.status)}`, task.status));
    specDrawer.appendChild(head);

    if (task.summary) specDrawer.appendChild(elRich("p", "wb-task-spec-summary", task.summary));

    const meta = el("div", "wb-task-spec-meta");
    if (task.owner) meta.appendChild(el("span", "wb-chip", `owner: ${task.owner}`));
    if (task.domain) meta.appendChild(el("span", "wb-chip", `domain: ${task.domain}`));
    if (task.receiptCommit || task.provenance) {
      meta.appendChild(
        renderProvenanceStamp(
          task.provenance ?? {
            label: "receipt",
            commit: task.receiptCommit,
            date: task.receiptAt,
            verified: false,
          }
        )
      );
    }
    specDrawer.appendChild(meta);

    if (task.specDetails && task.specDetails.length > 0) {
      const ul = el("ul", "wb-tradeoff-list");
      for (const detail of task.specDetails) ul.appendChild(elRich("li", "", detail));
      specDrawer.appendChild(ul);
    }

    if (task.artifacts && task.artifacts.length > 0) {
      const artWrap = el("div", "wb-task-artifacts");
      artWrap.appendChild(el("strong", "", "Artifacts: "));
      for (const a of task.artifacts) {
        artWrap.appendChild(el("code", "wb-inline-code", a));
      }
      specDrawer.appendChild(artWrap);
    }

    if (task.specCode) {
      specDrawer.appendChild(
        renderCodePane(task.specCode, task.specLanguage ?? "typescript", {
          sourcePath: task.sourcePath,
          sourceLine: task.sourceLine,
        })
      );
    }

    const actions = el("div", "wb-task-spec-actions");
    const inspectBtn = el("button", "wb-btn wb-btn-ghost", "Open in Inspector");
    inspectBtn.type = "button";
    inspectBtn.addEventListener("click", () => store.selectTarget(task.targetId));
    const commentBtn = el("button", "wb-btn wb-btn-primary", "Request Change");
    commentBtn.type = "button";
    commentBtn.addEventListener("click", () => {
      store.openFeedbackForTarget(task.targetId, "change", `${task.taskId} · ${task.title}`);
    });
    actions.append(inspectBtn, commentBtn);
    specDrawer.appendChild(actions);
  };

  lower.append(tableWrap, specDrawer);
  root.appendChild(lower);
  syncMatrixHighlight();
  renderTaskSpecDetail();

  return {
    element: root,
    setSelectedTarget(targetId: string | null) {
      dagHandle.setSelectedTarget(targetId);
      if (targetId && taskByTarget.has(targetId)) {
        selectedTaskId = taskByTarget.get(targetId)!.taskId;
        syncMatrixHighlight();
        renderTaskSpecDetail();
      }
    },
    destroy() {
      dagHandle.destroy();
    },
  };
}

/* ── Evidence & Ledger Table ─────────────────────────────────────────────── */

const STRICT_CHECK_STATUSES = new Set([
  "passed",
  "failed",
  "not run",
  "inconclusive",
  "stale-needs-rerun",
]);

export function renderEvidenceLedgerTable(
  ledger: LedgerTableSpec,
  revision: RevisionData,
  store: WorkbenchStore
): HTMLElement {
  const root = el("section", "wb-card wb-ledger-table");
  if (ledger.targetId) root.setAttribute("data-wb-target", ledger.targetId);

  const revCommit = revision.commit?.trim() ?? "";
  const ledgerCommit = ledger.subjectCommit?.trim() ?? "";
  const ledgerStale =
    !revCommit ||
    ledger.stale === true ||
    Boolean(ledgerCommit && ledgerCommit !== revCommit);
  const isStale = (row: LedgerRow): boolean => {
    if (ledgerStale) return true;
    if (row.stale === true || row.status === "stale-needs-rerun") return true;
    const rowCommit = row.commit?.trim() ?? "";
    if (rowCommit && rowCommit !== revCommit) return true;
    return false;
  };

  const anyRowStale = ledger.rows.some((row) => isStale(row));
  const verificationSummaryStale =
    ledger.variant === "verification" && (ledgerStale || anyRowStale);

  const activeFilters = new Map<string, string>();
  let searchQuery = "";
  let sortKey = "rowId";
  let sortDir: 1 | -1 = 1;
  const expandedRows = new Set<string>();

  const header = el("div", "wb-card-header");
  const hLeft = el("div", "wb-ledger-header-left");
  hLeft.appendChild(el("h3", "wb-card-title", ledger.title));
  const countBadge = el("span", "wb-badge wb-status-neutral wb-tabular");
  hLeft.appendChild(countBadge);
  if (ledgerStale || verificationSummaryStale) {
    hLeft.appendChild(el("span", "wb-badge wb-status-stop", "stale-needs-rerun"));
  }
  header.appendChild(hLeft);

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "wb-input wb-ledger-search";
  searchInput.placeholder = "Filter rows, paths, evidence…";
  searchInput.setAttribute("aria-label", `Filter ${ledger.title}`);
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderTable();
  });
  header.appendChild(searchInput);
  root.appendChild(header);

  // Optional summary cards
  if (ledger.summaryCards && ledger.summaryCards.length > 0) {
    const strip = el("div", "wb-metrics-strip");
    for (const s of ledger.summaryCards) {
      const c = el(
        "div",
        `wb-metric-pill ${statusClass(verificationSummaryStale ? "stale-needs-rerun" : s.tone)}`
      );
      if (verificationSummaryStale) {
        c.setAttribute("data-wb-stale", "true");
        c.appendChild(el("span", "wb-metric-label", `${s.label} — STALE (commit mismatch)`));
        c.appendChild(el("strong", "wb-metric-value wb-tabular", "stale-needs-rerun"));
      } else {
        c.appendChild(el("span", "wb-metric-label", s.label));
        c.appendChild(el("strong", "wb-metric-value wb-tabular", String(s.value)));
      }
      strip.appendChild(c);
    }
    root.appendChild(strip);
  }

  // Facet chip bar
  const facetBar = el("div", "wb-facet-bar");
  const facetDefs = ledger.facets ?? [
    { key: "bucket", label: "Bucket" },
    { key: "category", label: "Category" },
    { key: "severity", label: "Severity" },
    { key: "status", label: "Status" },
  ];

  const getRowFacetValue = (row: LedgerRow, key: string): string | undefined => {
    if (key === "category") return row.category;
    if (key === "severity") return row.severity;
    if (key === "bucket") return row.bucket;
    if (key === "status") return isStale(row) ? "stale-needs-rerun" : row.status;
    const f = row.fields?.[key];
    return f !== undefined ? String(f) : undefined;
  };

  const renderFacets = (): void => {
    facetBar.innerHTML = "";
    for (const def of facetDefs) {
      const vals =
        def.values && def.values.length > 0
          ? def.values
          : Array.from(
              new Set(
                ledger.rows
                  .map((r) => getRowFacetValue(r, def.key))
                  .filter((v): v is string => Boolean(v))
              )
            );
      if (vals.length === 0) continue;

      const group = el("div", "wb-facet-group");
      group.appendChild(el("span", "wb-facet-group-label", `${def.label}:`));
      for (const val of vals) {
        const active = activeFilters.get(def.key) === val;
        const count = ledger.rows.filter((r) => getRowFacetValue(r, def.key) === val).length;
        const chip = el("button", `wb-chip${active ? " is-active" : ""}`);
        chip.type = "button";
        chip.setAttribute("aria-pressed", String(active));
        chip.textContent = `${val} (${count})`;
        chip.addEventListener("click", () => {
          if (active) activeFilters.delete(def.key);
          else activeFilters.set(def.key, val);
          renderFacets();
          renderTable();
        });
        group.appendChild(chip);
      }
      facetBar.appendChild(group);
    }

    if (activeFilters.size > 0 || searchQuery.length > 0) {
      const reset = el("button", "wb-btn wb-btn-ghost", "Clear Filters");
      reset.type = "button";
      reset.addEventListener("click", () => {
        activeFilters.clear();
        searchQuery = "";
        searchInput.value = "";
        renderFacets();
        renderTable();
      });
      facetBar.appendChild(reset);
    }
  };
  root.appendChild(facetBar);

  const tableWrap = el("div", "wb-table-scroll");
  root.appendChild(tableWrap);

  const getSortValue = (row: LedgerRow, key: string): string | number => {
    switch (key) {
      case "rowId":
        return row.rowId;
      case "title":
        return row.title;
      case "category":
        return row.category ?? "";
      case "severity":
        return row.severity ?? row.bucket ?? "";
      case "status":
        return isStale(row) ? "stale-needs-rerun" : row.status;
      case "durationMs":
        return row.durationMs ?? -1;
      case "sourcePath":
        return formatSourceAnchor(row.sourcePath, row.sourceLine);
      default:
        return row.fields?.[key] ?? "";
    }
  };

  const renderTable = (): void => {
    const filtered = ledger.rows.filter((row) => {
      for (const [k, v] of activeFilters.entries()) {
        if (getRowFacetValue(row, k) !== v) return false;
      }
      if (searchQuery) {
        const hay = [
          row.rowId,
          row.title,
          row.category ?? "",
          row.severity ?? "",
          row.bucket ?? "",
          row.status,
          row.sourcePath ?? "",
          row.evidence ?? "",
          row.reviewer ?? "",
          ...(row.tags ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const av = getSortValue(a, sortKey);
      const bv = getSortValue(b, sortKey);
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * sortDir;
      }
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * sortDir;
    });

    countBadge.textContent = `${filtered.length} / ${ledger.rows.length}`;
    tableWrap.innerHTML = "";

    const cols = ledger.columns ?? [
      { key: "rowId", label: "ID", sortable: true },
      { key: "title", label: ledger.variant === "verification" ? "Check" : "Item", sortable: true },
      { key: "category", label: "Category", sortable: true },
      { key: "status", label: "Status", sortable: true },
      { key: "sourcePath", label: "Source", sortable: true },
    ];

    const table = el("table", "wb-data-table");
    const thead = document.createElement("thead");
    const trHead = document.createElement("tr");
    for (const col of cols) {
      const th = el("th", col.numeric ? "is-numeric" : "");
      if (col.sortable !== false) {
        const btn = el("button", "wb-sort-btn");
        btn.type = "button";
        const arrow = sortKey === col.key ? (sortDir === 1 ? " ↑" : " ↓") : "";
        btn.textContent = `${col.label}${arrow}`;
        btn.addEventListener("click", () => {
          if (sortKey === col.key) sortDir = sortDir === 1 ? -1 : 1;
          else {
            sortKey = col.key;
            sortDir = 1;
          }
          renderTable();
        });
        th.appendChild(btn);
      } else {
        th.textContent = col.label;
      }
      trHead.appendChild(th);
    }
    trHead.appendChild(el("th", "", "Actions"));
    thead.appendChild(trHead);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    if (filtered.length === 0) {
      const emptyTr = el("tr");
      const emptyTd = el("td", "wb-empty-note", "No rows match the active filters.");
      emptyTd.colSpan = cols.length + 1;
      emptyTr.appendChild(emptyTd);
      tbody.appendChild(emptyTr);
    } else {
      for (const row of filtered) {
        const stale = isStale(row);
        const expanded = expandedRows.has(row.rowId);
        const tr = el("tr", `wb-ledger-row${expanded ? " is-expanded" : ""}`);
        tr.setAttribute("data-wb-target", row.targetId);

        for (const col of cols) {
          const td = el("td", col.numeric ? "wb-tabular is-numeric" : "");
          if (col.key === "status") {
            const rawStatus = row.status;
            const strictWarning =
              ledger.variant === "verification" && !STRICT_CHECK_STATUSES.has(rawStatus);
            if (stale) {
              td.appendChild(
                el("span", `wb-badge ${statusClass("stale-needs-rerun")}`, "stale-needs-rerun")
              );
              if (rawStatus && rawStatus !== "stale-needs-rerun") {
                td.appendChild(el("span", "wb-chip", `recorded: ${rawStatus}`));
              }
            } else {
              td.appendChild(
                el("span", `wb-badge ${statusClass(rawStatus)}`, rawStatus)
              );
            }
            if (strictWarning) {
              td.appendChild(el("span", "wb-badge wb-status-stop", "non-standard-status"));
            }
          } else if (col.key === "sourcePath") {
            const anchor = formatSourceAnchor(row.sourcePath, row.sourceLine);
            if (anchor) {
              td.appendChild(el("code", "wb-inline-code", anchor));
            } else {
              td.textContent = "—";
            }
            if (row.sourceMoved) {
              td.appendChild(el("span", "wb-badge wb-status-wait", "source-moved"));
            }
          } else if (col.key === "severity" || col.key === "bucket") {
            const val = col.key === "severity" ? row.severity : row.bucket;
            if (val) {
              td.appendChild(el("span", `wb-badge ${statusClass(val)}`, val));
            } else {
              td.textContent = "—";
            }
          } else if (col.key === "durationMs") {
            td.textContent = row.durationMs !== undefined ? `${row.durationMs}ms` : "—";
          } else if (col.key === "rowId") {
            td.className = "wb-mono-cell wb-tabular";
            td.textContent = row.rowId;
          } else if (col.key === "title") {
            td.appendChild(el("strong", "wb-row-title", row.title));
            if (row.metric) {
              td.appendChild(el("span", "wb-chip wb-tabular", row.metric));
            }
          } else {
            const v = getSortValue(row, col.key);
            td.textContent = v === "" ? "—" : String(v);
          }
          tr.appendChild(td);
        }

        const actTd = el("td", "wb-row-actions");
        const expBtn = el("button", "wb-btn wb-btn-ghost", expanded ? "Hide" : "Evidence");
        expBtn.type = "button";
        expBtn.setAttribute("aria-expanded", String(expanded));
        expBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (expanded) expandedRows.delete(row.rowId);
          else expandedRows.add(row.rowId);
          renderTable();
        });
        const insBtn = el("button", "wb-btn wb-btn-ghost", "Inspect");
        insBtn.type = "button";
        insBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          store.selectTarget(row.targetId);
        });
        actTd.append(expBtn, insBtn);
        tr.appendChild(actTd);

        tr.addEventListener("click", () => store.selectTarget(row.targetId));
        tbody.appendChild(tr);

        if (expanded) {
          const expTr = el("tr", "wb-ledger-detail-row");
          const expTd = el("td");
          expTd.colSpan = cols.length + 1;

          const detail = el("div", "wb-ledger-evidence");
          if (row.evidence) {
            detail.appendChild(elRich("p", "wb-evidence-text", row.evidence));
          }
          if (row.command) {
            detail.appendChild(el("code", "wb-evidence-cmd", `$ ${row.command}`));
          }
          const meta = el("div", "wb-evidence-meta");
          const effectiveCommit = row.commit?.trim() || ledgerCommit;
          if (effectiveCommit || stale) {
            meta.appendChild(
              el(
                "span",
                `wb-chip ${stale ? "wb-status-stop" : ""}`,
                effectiveCommit
                  ? `commit: ${effectiveCommit.slice(0, 8)}${stale ? " (stale-needs-rerun)" : ""}`
                  : "commit: missing (stale-needs-rerun)"
              )
            );
          }
          if (row.reviewer) meta.appendChild(el("span", "wb-chip", `reviewer: ${row.reviewer}`));
          if (row.provenance) meta.appendChild(renderProvenanceStamp(row.provenance));

          const commentBtn = el("button", "wb-btn wb-btn-ghost", "Comment on row");
          commentBtn.type = "button";
          commentBtn.addEventListener("click", () => {
            store.openFeedbackForTarget(row.targetId, "change", `${row.rowId} · ${row.title}`);
          });
          meta.appendChild(commentBtn);
          detail.appendChild(meta);
          expTd.appendChild(detail);
          expTr.appendChild(expTd);
          tbody.appendChild(expTr);
        }
      }
    }

    table.appendChild(tbody);
    tableWrap.appendChild(table);
  };

  renderFacets();
  renderTable();
  return root;
}

/* ── Ontology Table, Review Verdicts, Prose Blocks ───────────────────────── */

export function renderOntologyTable(
  rows: OntologyRowSpec[],
  store: WorkbenchStore
): HTMLElement {
  const card = el("div", "wb-card wb-ontology-card");
  const wrap = el("div", "wb-table-scroll");
  const table = el("table", "wb-data-table wb-ontology-table");
  const thead = document.createElement("thead");
  const htr = document.createElement("tr");
  for (const h of [
    "Unit",
    "Definition",
    "Responsibility",
    "Boundary",
    "Relations",
    "Dependencies",
    "Properties",
  ]) {
    htr.appendChild(el("th", "", h));
  }
  thead.appendChild(htr);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (const row of rows) {
    const tr = el("tr", "wb-ontology-row");
    tr.setAttribute("data-wb-target", row.targetId);
    const nameTd = el("td");
    nameTd.appendChild(el("strong", "", row.name));
    if (row.status) {
      nameTd.appendChild(el("span", `wb-badge ${statusClass(row.status)}`, row.status));
    }
    tr.append(
      nameTd,
      elRich("td", "", row.ontology.definition),
      elRich("td", "", row.ontology.responsibility),
      elRich("td", "", row.ontology.boundary),
      elRich("td", "", row.ontology.relations),
      elRich("td", "", row.ontology.dependencies),
      elRich("td", "wb-mono-cell", row.ontology.properties)
    );
    tr.style.cursor = "pointer";
    tr.addEventListener("click", () => store.selectTarget(row.targetId));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.appendChild(table);
  card.appendChild(wrap);
  return card;
}

export function renderReviewVerdicts(
  verdicts: ReviewVerdictSpec[],
  revision: RevisionData,
  store: WorkbenchStore,
  sectionSubjectCommit?: string
): HTMLElement {
  const grid = el("div", "wb-verdict-grid");
  const revCommit = revision.commit?.trim() ?? "";
  const sectionCommit = sectionSubjectCommit?.trim() ?? "";
  const sectionStale = Boolean(sectionCommit && sectionCommit !== revCommit);

  for (const v of verdicts) {
    const verdictCommit = v.subjectCommit?.trim() ?? "";
    const stale =
      !revCommit ||
      sectionStale ||
      v.stale === true ||
      v.verdict === "stale-needs-rerun" ||
      Boolean(verdictCommit && verdictCommit !== revCommit);
    const card = el("article", "wb-card wb-verdict-card");
    card.setAttribute("data-wb-target", v.targetId);

    const head = el("div", "wb-card-header");
    head.appendChild(el("h3", "wb-card-title", `${v.reviewer} · ${v.scope}`));
    const badges = el("div", "wb-verdict-badges");
    badges.appendChild(
      el(
        "span",
        `wb-badge ${statusClass(stale ? "stale-needs-rerun" : v.verdict)}`,
        stale ? "stale-needs-rerun" : v.verdict
      )
    );
    if (stale && v.verdict && v.verdict !== "stale-needs-rerun") {
      const recordedCommit = verdictCommit || sectionCommit;
      badges.appendChild(
        el(
          "span",
          "wb-chip",
          recordedCommit
            ? `prior ${v.verdict} @${recordedCommit.slice(0, 8)}`
            : `prior ${v.verdict}`
        )
      );
    }
    if (v.findingsCount !== undefined) {
      badges.appendChild(el("span", "wb-chip wb-tabular", `${v.findingsCount} findings`));
    }
    head.appendChild(badges);
    card.appendChild(head);

    if (v.provenance) card.appendChild(renderProvenanceStamp(v.provenance));
    card.appendChild(elRich("p", "wb-verdict-summary", v.summary));

    if (v.findings && v.findings.length > 0) {
      const ul = el("ul", "wb-finding-list");
      for (const f of v.findings) {
        const li = el("li", "wb-finding-item");
        li.appendChild(el("span", `wb-badge ${statusClass(f.severity)}`, f.severity));
        li.appendChild(elRich("span", "", f.text));
        const anchor = formatSourceAnchor(f.sourcePath, f.sourceLine);
        if (anchor) li.appendChild(el("code", "wb-inline-code", anchor));
        if (f.targetId) {
          const jump = el("button", "wb-btn wb-btn-ghost", "Jump");
          jump.type = "button";
          jump.addEventListener("click", () => store.selectTarget(f.targetId!));
          li.appendChild(jump);
        }
        ul.appendChild(li);
      }
      card.appendChild(ul);
    }

    grid.appendChild(card);
  }

  return grid;
}

export function renderProseSection(
  blocks: ProseBlockSpec[],
  store: WorkbenchStore
): HTMLElement {
  const wrap = el("div", "wb-prose-grid");
  for (const b of blocks) {
    const card = el("article", "wb-card wb-prose-card");
    if (b.targetId) card.setAttribute("data-wb-target", b.targetId);
    const head = el("div", "wb-card-header");
    head.appendChild(el("h3", "wb-card-title", b.heading));
    const anchor = formatSourceAnchor(b.sourcePath, b.sourceLine);
    if (anchor) head.appendChild(el("code", "wb-inline-code", anchor));
    card.appendChild(head);
    card.appendChild(elRich("p", "wb-prose-body", b.body));
    if (b.items && b.items.length > 0) {
      const ul = el("ul", "wb-tradeoff-list");
      for (const it of b.items) ul.appendChild(elRich("li", "", it));
      card.appendChild(ul);
    }
    if (b.targetId) {
      const foot = el("div", "wb-prose-foot");
      const btn = el("button", "wb-btn wb-btn-ghost", "Inspect");
      btn.type = "button";
      btn.addEventListener("click", () => store.selectTarget(b.targetId!));
      foot.appendChild(btn);
      card.appendChild(foot);
    }
    wrap.appendChild(card);
  }
  return wrap;
}

/* ── Docked Inspector Drawer ─────────────────────────────────────────────── */

export function renderInspectorContent(
  container: HTMLElement,
  target: TargetRecord | null,
  revision: RevisionData,
  store: WorkbenchStore,
  onClose: () => void
): void {
  container.innerHTML = "";

  const header = el("div", "wb-drawer-header");
  const hLeft = el("div", "wb-drawer-title-group");
  hLeft.appendChild(el("span", "wb-drawer-kicker", "Inspector"));
  hLeft.appendChild(el("h2", "wb-drawer-title", target ? target.label : "No Target Selected"));
  header.appendChild(hLeft);

  const closeBtn = el("button", "wb-btn wb-btn-ghost wb-drawer-close", "Close");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Close inspector (Escape)");
  closeBtn.addEventListener("click", onClose);
  header.appendChild(closeBtn);
  container.appendChild(header);

  const body = el("div", "wb-drawer-body");
  if (!target) {
    body.appendChild(
      el(
        "p",
        "wb-empty-note",
        "Select any addressable node, card, task, check, or row to inspect its 6-field Ontology, source location, and dependencies."
      )
    );
    container.appendChild(body);
    return;
  }

  // Identity & status strip
  const meta = el("div", "wb-inspector-meta");
  meta.appendChild(el("code", "wb-inline-code", target.targetId));
  meta.appendChild(el("span", "wb-chip", target.kind));
  if (target.status) {
    meta.appendChild(el("span", `wb-badge ${statusClass(target.status)}`, target.status));
  }
  body.appendChild(meta);

  const anchor = formatSourceAnchor(target.sourcePath, target.sourceLine);
  if (anchor) {
    const srcRow = el("div", "wb-inspector-source");
    srcRow.appendChild(el("span", "wb-inspector-label", "Source"));
    srcRow.appendChild(el("code", "wb-inline-code", anchor));
    body.appendChild(srcRow);
  }

  if (target.provenance) {
    body.appendChild(renderProvenanceStamp(target.provenance));
  }

  if (target.quote) {
    const q = el("blockquote", "wb-inspector-quote", target.quote);
    body.appendChild(q);
  }

  // Primary handoff action to Feedback Drawer
  const actionRow = el("div", "wb-inspector-actions");
  const requestBtn = el("button", "wb-btn wb-btn-primary", "Request Change on Target");
  requestBtn.type = "button";
  requestBtn.addEventListener("click", () => {
    store.openFeedbackForTarget(target.targetId, "change", target.quote);
  });
  const clarifyBtn = el("button", "wb-btn wb-btn-ghost", "Clarify");
  clarifyBtn.type = "button";
  clarifyBtn.addEventListener("click", () => {
    store.openFeedbackForTarget(target.targetId, "clarify", target.quote);
  });
  actionRow.append(requestBtn, clarifyBtn);
  body.appendChild(actionRow);

  // Full 6-field Ontology
  if (target.ontology) {
    const section = el("div", "wb-inspector-section");
    section.appendChild(el("h3", "wb-subheading", "6-Field Ontology"));
    const dl = el("dl", "wb-ontology-dl");
    const fields: Array<[string, string]> = [
      ["Definition", target.ontology.definition],
      ["Responsibility", target.ontology.responsibility],
      ["Boundary", target.ontology.boundary],
      ["Relations", target.ontology.relations],
      ["Dependencies", target.ontology.dependencies],
      ["Properties", target.ontology.properties],
    ];
    for (const [label, val] of fields) {
      dl.appendChild(el("dt", "", label));
      dl.appendChild(elRich("dd", "", val));
    }
    section.appendChild(dl);
    body.appendChild(section);
  }

  // Optional I/O & Guards
  if (target.io) {
    const ioSec = el("div", "wb-inspector-section");
    ioSec.appendChild(el("h3", "wb-subheading", "Interface & Guards"));
    const groups: Array<[string, string[] | undefined]> = [
      ["Inputs", target.io.inputs],
      ["Outputs", target.io.outputs],
      ["Guards", target.io.guards],
    ];
    for (const [label, list] of groups) {
      if (!list || list.length === 0) continue;
      ioSec.appendChild(el("span", "wb-inspector-label", label));
      const ul = el("ul", "wb-tradeoff-list");
      for (const item of list) ul.appendChild(elRich("li", "", item));
      ioSec.appendChild(ul);
    }
    body.appendChild(ioSec);
  }

  // Clickable dependency trace links
  if (target.relations && target.relations.length > 0) {
    const relSec = el("div", "wb-inspector-section");
    relSec.appendChild(el("h3", "wb-subheading", "Dependency Trace"));
    const list = el("ul", "wb-relation-list");
    for (const rel of target.relations) {
      const li = el("li", "wb-relation-item");
      const arrow = rel.direction === "in" ? "←" : rel.direction === "bi" ? "↔" : "→";
      li.appendChild(el("span", "wb-relation-verb", `${rel.verb} ${arrow}`));
      if (rel.targetId && revision.targets[rel.targetId]) {
        const jump = el("button", "wb-link-btn", rel.label);
        jump.type = "button";
        jump.addEventListener("click", () => store.selectTarget(rel.targetId!));
        li.appendChild(jump);
      } else {
        li.appendChild(el("span", "", rel.label));
      }
      list.appendChild(li);
    }
    relSec.appendChild(list);
    body.appendChild(relSec);
  }

  // Dispositions anchored to this target
  const relatedDispositions = revision.feedbackDispositions.filter(
    (d) => d.targetId === target.targetId
  );
  if (relatedDispositions.length > 0) {
    const dispSec = el("div", "wb-inspector-section");
    dispSec.appendChild(
      el("h3", "wb-subheading", `Reconciled Feedback (${relatedDispositions.length})`)
    );
    for (const d of relatedDispositions) {
      const box = el("div", "wb-mini-disposition");
      const row = el("div", "wb-mini-disp-head");
      row.appendChild(el("code", "wb-inline-code", d.commentId));
      row.appendChild(el("span", `wb-badge ${statusClass(d.disposition)}`, d.disposition));
      box.append(row, elRich("p", "", d.requestText));
      if (d.resolutionNote) box.appendChild(elRich("p", "wb-disp-note", d.resolutionNote));
      dispSec.appendChild(box);
    }
    body.appendChild(dispSec);
  }

  if (target.notes) {
    const noteSec = el("div", "wb-inspector-section");
    noteSec.appendChild(el("h3", "wb-subheading", "Notes"));
    noteSec.appendChild(elRich("p", "", target.notes));
    body.appendChild(noteSec);
  }

  container.appendChild(body);
}

export { statusToTone };
