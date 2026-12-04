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

import {
  createRuntimeIcon,
  formatAgentAttribution,
  statusClass,
  statusToTone,
  type WorkbenchStore,
} from "./state";
import {
  buildTaskDagSpec,
  createInteractiveFigureStage,
  type FigureStageHandle,
} from "./svg-diagram";
import type {
  CodebaseStructureSpec,
  CodeLanguage,
  DecisionGateSpec,
  FigureDiagramSpec,
  FigureStep,
  LedgerRow,
  LedgerTableSpec,
  OntologyRowSpec,
  PageData,
  PageKind,
  ParityPanelSpec,
  ProseBlockSpec,
  ProvenanceInfo,
  ReviewVerdictSpec,
  RevisionData,
  SheetIndexGroup,
  SheetIndexIssueChip,
  SheetIndexSpec,
  SheetReadiness,
  SpecimenGround,
  SpecimenGridSpec,
  SummaryStripCluster,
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
  const safe = typeof text === "string" ? text : text == null ? "" : String(text);
  if (safe.includes("`")) {
    node.innerHTML = renderInlineCode(safe);
  } else {
    node.textContent = safe;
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

export function renderInlineBrandIcon(name: string, size = 16): SVGSVGElement {
  const svg = renderIcon(name, "brand", size);
  svg.setAttribute("class", "wb-icon wb-brand-icon wb-brand-icon-inline");
  return svg;
}

export function formatSourceAnchor(path?: string, line?: number): string {
  if (!path) return "";
  return line !== undefined ? `${path}:${line}` : path;
}

/* ── Pinpoint Semantic Glyphs, 3-Bar Severity Meters & Stage Filter Bus ──── */

export function statusGlyph(status?: string): string {
  const tone = statusToTone(status);
  const s = (status ?? "").toLowerCase();
  if (tone === "ok") return "✓";
  if (tone === "wait") return s === "open" ? "○" : "◐";
  if (tone === "stop") return s === "blocker" || s === "stale-needs-rerun" ? "◇" : "×";
  return "○";
}

export function renderStatusBadge(
  label: string,
  statusForTone?: string,
  extraBadgeClass = ""
): HTMLElement {
  const effective = statusForTone ?? label;
  const toneClass = statusClass(effective);
  const wrap = el("span", `wb-status-inline ${toneClass}`);
  const glyph = el("span", `wb-glyph ${toneClass}`, statusGlyph(effective));
  glyph.setAttribute("aria-hidden", "true");
  const badge = el(
    "span",
    `wb-badge ${toneClass}${extraBadgeClass ? ` ${extraBadgeClass}` : ""}`,
    label
  );
  wrap.append(glyph, badge);
  return wrap;
}

export function severityToLevel(severity?: string): 1 | 2 | 3 {
  const s = (severity ?? "").toLowerCase();
  if (s === "high" || s === "blocker" || s === "critical") return 3;
  if (s === "medium" || s === "med" || s === "moderate") return 2;
  return 1;
}

export function renderSeverityBars(level: 1 | 2 | 3): HTMLElement {
  const bars = el("span", "wb-sev-bars");
  bars.setAttribute("data-level", String(level));
  bars.setAttribute("aria-hidden", "true");
  for (let i = 1; i <= 3; i++) {
    bars.appendChild(el("span", `wb-sev-bar${i <= level ? " is-on" : ""}`));
  }
  return bars;
}

export function renderSeverityMeter(severity: string, showLabel = true): HTMLElement {
  const level = severityToLevel(severity);
  const wrap = el("span", "wb-sev-cell");
  wrap.setAttribute("data-severity", severity.toLowerCase());
  wrap.appendChild(renderSeverityBars(level));
  if (showLabel) {
    wrap.appendChild(el("span", "wb-sev-label", severity));
  }
  return wrap;
}

export interface SummaryFilterTarget {
  targetLedgerId?: string;
  targetVariant?: LedgerTableSpec["variant"];
}

export interface RegisteredLedgerTarget {
  ledgerId: string;
  variant: LedgerTableSpec["variant"];
  sectionId?: string;
  applyFilter: (key: string, value: string) => void;
  getFilters: () => ReadonlyMap<string, string>;
}

export interface StageFilterBus {
  registerLedger: (entry: RegisteredLedgerTarget) => void;
  notifyLedgerFilters: (ledgerId: string, activeFilters: ReadonlyMap<string, string>) => void;
  resolveTargetLedgerId: (target?: SummaryFilterTarget) => string | undefined;
  toggleSummaryFilter: (key: string, value: string, target?: SummaryFilterTarget) => void;
  getTargetFilters: (target?: SummaryFilterTarget) => ReadonlyMap<string, string>;
  subscribeSummary: (
    fn: (ledgerId: string, activeFilters: ReadonlyMap<string, string>) => void
  ) => () => void;
}

export function createStageFilterBus(pageKind?: PageKind): StageFilterBus {
  const ledgers: RegisteredLedgerTarget[] = [];
  const summaryListeners = new Set<
    (ledgerId: string, activeFilters: ReadonlyMap<string, string>) => void
  >();

  const findTarget = (target?: SummaryFilterTarget): RegisteredLedgerTarget | undefined => {
    if (target?.targetLedgerId) {
      const exact = ledgers.find(
        (l) => l.ledgerId === target.targetLedgerId || l.sectionId === target.targetLedgerId
      );
      if (exact) return exact;
    }
    if (target?.targetVariant) {
      const byVar = ledgers.find((l) => l.variant === target.targetVariant);
      if (byVar) return byVar;
    }
    if (pageKind === "issues") {
      const primary = ledgers.find((l) => l.variant === "issues" || l.variant === "risks");
      if (primary) return primary;
    } else if (pageKind === "verification" || pageKind === "results") {
      const primary = ledgers.find((l) => l.variant === "verification");
      if (primary) return primary;
    } else if (pageKind === "discussion") {
      const primary = ledgers.find((l) => l.variant === "decisions");
      if (primary) return primary;
    }
    return ledgers[0];
  };

  return {
    registerLedger(entry: RegisteredLedgerTarget) {
      const idx = ledgers.findIndex((l) => l.ledgerId === entry.ledgerId);
      if (idx >= 0) ledgers[idx] = entry;
      else ledgers.push(entry);
    },
    notifyLedgerFilters(ledgerId: string, activeFilters: ReadonlyMap<string, string>) {
      for (const fn of summaryListeners) {
        fn(ledgerId, activeFilters);
      }
    },
    resolveTargetLedgerId(target?: SummaryFilterTarget) {
      return findTarget(target)?.ledgerId;
    },
    toggleSummaryFilter(key: string, value: string, target?: SummaryFilterTarget) {
      const resolved = findTarget(target);
      if (!resolved) return;
      resolved.applyFilter(key, value);
    },
    getTargetFilters(target?: SummaryFilterTarget) {
      const resolved = findTarget(target);
      return resolved ? resolved.getFilters() : new Map<string, string>();
    },
    subscribeSummary(
      fn: (ledgerId: string, activeFilters: ReadonlyMap<string, string>) => void
    ) {
      summaryListeners.add(fn);
      return () => {
        summaryListeners.delete(fn);
      };
    },
  };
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
    const labelText = fallbackLabel ?? "unverified";
    wrap.appendChild(el("span", "wb-provenance-text wb-provenance-muted", labelText));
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
      : (fallbackLabel ?? (verified ? "verified" : "unverified"));

  wrap.appendChild(el("span", "wb-provenance-dot"));
  const rtIco = createRuntimeIcon(info.runtime, 14, info.model ?? info.label);
  if (rtIco) {
    wrap.appendChild(rtIco);
  }
  wrap.appendChild(
    el(
      "span",
      verified ? "wb-provenance-text" : "wb-provenance-text wb-provenance-muted",
      summaryText
    )
  );
  if (!verified && summaryText !== "unverified" && !summaryText.toLowerCase().includes("unverified")) {
    wrap.appendChild(el("span", "wb-provenance-muted", "· unverified"));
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

export function referencesVerificationData(
  revision: RevisionData,
  fields: {
    id?: string;
    label?: string;
    value?: string | number;
    note?: string;
    summary?: string;
    pageId?: string;
    targetId?: string;
    verificationRelated?: boolean;
  }
): boolean {
  if (fields.verificationRelated === true) return true;
  const verificationPageIds = new Set(
    revision.pages.filter((p) => p.kind === "verification").map((p) => p.pageId)
  );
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
  const text = [
    fields.id,
    fields.label,
    fields.value !== undefined ? String(fields.value) : undefined,
    fields.note,
    fields.summary,
  ]
    .filter((s): s is string => Boolean(s))
    .join(" ");
  return VERIFICATION_SUMMARY_RE.test(text);
}

const PASSING_CLAIM_RE = /\b(passed|pass|passing|accept|accepted|verified|ok|green|clean)\b|✓/i;

function stripPassingClaims(text: string): string {
  return text
    .replace(/✓/g, "")
    .replace(/\b(passed|pass|passing|accept|accepted|verified|ok|green|clean)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s·:—-]+$/g, "")
    .replace(/^[\s·:—-]+/g, "")
    .trim();
}

export function sanitizeDiagramForStaleVerification(
  diagram: FigureDiagramSpec,
  page: PageData,
  revision: RevisionData
): FigureDiagramSpec {
  if (!isRevisionVerificationStale(revision)) return diagram;
  const isVerificationFigure =
    page.kind === "verification" ||
    (page.kind === "results" &&
      (diagram.chartKind === "pipeline" ||
        referencesVerificationData(revision, {
          id: diagram.id,
          label: diagram.title,
          targetId: diagram.targetId,
        }))) ||
    referencesVerificationData(revision, {
      id: diagram.id,
      label: diagram.title,
      targetId: diagram.targetId,
    });
  if (!isVerificationFigure) return diagram;

  const sanitizeStep = (step: FigureStep): FigureStep =>
    PASSING_CLAIM_RE.test(`${step.title} ${step.caption}`)
      ? {
          ...step,
          title: stripPassingClaims(step.title) || "stale-needs-rerun",
          caption: "stale-needs-rerun — verification receipts do not match active commit; rerun required.",
        }
      : step;

  const nodes = diagram.nodes.map((node) => {
    const statusLower = (node.status ?? "").toLowerCase();
    const combinedText = `${node.label} ${node.sublabel ?? ""}`;
    const claimsPassing =
      statusToTone(node.status) === "ok" || PASSING_CLAIM_RE.test(combinedText);
    const hasZeroNotRun = /\b0\s+not[- ]?run\b/i.test(combinedText);
    const isNotRun =
      !claimsPassing &&
      !hasZeroNotRun &&
      (statusLower === "not run" ||
        statusLower === "not-run" ||
        /\bnot[- ]?run\b/i.test(node.sublabel ?? ""));
    if (isNotRun) return node;

    if (!claimsPassing && typeof node.barRatio !== "number") {
      return node;
    }

    const cleanedLabel = PASSING_CLAIM_RE.test(node.label)
      ? stripPassingClaims(node.label) || "stale-needs-rerun"
      : node.label;
    const sanitizedChips = node.chips
      ? node.chips.map((c) => (statusToTone(c) === "ok" || PASSING_CLAIM_RE.test(c) ? "stale-needs-rerun" : c))
      : undefined;

    return {
      ...node,
      label: cleanedLabel,
      sublabel: "stale — rerun required",
      status: "stale-needs-rerun",
      barRatio: typeof node.barRatio === "number" ? 0 : undefined,
      barLabel: typeof node.barRatio === "number" || node.barLabel ? "stale" : undefined,
      chips: sanitizedChips,
    };
  });

  const baseTitle = stripPassingClaims(diagram.title) || diagram.title;
  const staleTitle = baseTitle.toLowerCase().includes("stale-needs-rerun")
    ? baseTitle
    : `${baseTitle} — stale-needs-rerun`;

  return {
    ...diagram,
    title: staleTitle,
    nodes,
    steps: diagram.steps ? diagram.steps.map(sanitizeStep) : undefined,
    scenarios: diagram.scenarios
      ? diagram.scenarios.map((sc) => ({
          ...sc,
          steps: sc.steps.map(sanitizeStep),
        }))
      : undefined,
  };
}

/* ── 4-Cluster Monochrome Summary Strip (.wb-strip) ──────────────────────── */

export function renderSummaryStrip(
  clusters: SummaryStripCluster[],
  revision: RevisionData,
  store: WorkbenchStore,
  filterBus?: StageFilterBus
): HTMLElement {
  const strip = el("div", "wb-strip");
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-label", "Summary Strip");

  const verificationStale = isRevisionVerificationStale(revision);
  const filterButtons: Array<{
    btn: HTMLButtonElement;
    key: string;
    value: string;
    target: SummaryFilterTarget;
  }> = [];

  for (const cluster of clusters) {
    const clusterStale =
      verificationStale &&
      referencesVerificationData(revision, {
        id: cluster.id,
        label: cluster.label,
        value: cluster.value,
        summary: cluster.sublabel,
        pageId: cluster.pageId,
        targetId: cluster.targetId,
        verificationRelated: cluster.verificationRelated,
      });

    const clusterEl = el(
      "div",
      `wb-strip-cluster${clusterStale ? " wb-status-stop is-stale" : ""}`
    );
    if (cluster.id) clusterEl.setAttribute("data-cluster-id", cluster.id);
    if (clusterStale) clusterEl.setAttribute("data-wb-stale", "true");

    if (cluster.items && cluster.items.length > 0) {
      clusterEl.appendChild(el("div", "wb-strip-k", cluster.label));
      const itemsRow = el("div", "wb-strip-items");
      for (const item of cluster.items) {
        const itemStale =
          clusterStale ||
          (verificationStale &&
            referencesVerificationData(revision, {
              label: `${cluster.label} ${item.label}`,
              value: item.value,
              note: item.note,
              pageId: item.pageId,
              targetId: item.targetId,
              verificationRelated: item.verificationRelated,
            }));

        const isInteractive = Boolean(
          (item.filterKey && item.filterValue && filterBus) || item.targetId || item.pageId
        );
        const itemEl = isInteractive
          ? el("button", `wb-strip-item is-clickable${itemStale ? " wb-status-stop is-stale" : ""}`)
          : el("div", `wb-strip-item${itemStale ? " wb-status-stop is-stale" : ""}`);

        if (isInteractive) {
          (itemEl as HTMLButtonElement).type = "button";
        }
        if (item.targetId) itemEl.setAttribute("data-wb-target", item.targetId);
        if (itemStale) itemEl.setAttribute("data-wb-stale", "true");

        const top = el("div", "wb-strip-item-top");
        if (itemStale) {
          const g = el("span", "wb-glyph wb-status-stop", "◇");
          g.setAttribute("aria-hidden", "true");
          top.appendChild(g);
          top.appendChild(el("span", "wb-strip-val wb-tabular", "stale-needs-rerun"));
        } else {
          if (item.severityLevel) {
            top.appendChild(renderSeverityBars(item.severityLevel));
          } else if (item.glyph || item.tone) {
            const toneCls = item.tone ? statusClass(item.tone) : "wb-status-neutral";
            const g = el("span", `wb-glyph ${toneCls}`, item.glyph ?? statusGlyph(item.tone));
            g.setAttribute("aria-hidden", "true");
            top.appendChild(g);
          }
          top.appendChild(el("span", "wb-strip-val wb-tabular", String(item.value)));
        }
        itemEl.appendChild(top);
        itemEl.appendChild(el("span", "wb-strip-item-label", item.label));
        if (itemStale) {
          itemEl.appendChild(el("span", "wb-strip-note", "Stale · commit mismatch — rerun required"));
        } else if (item.note) {
          itemEl.appendChild(el("span", "wb-strip-note", item.note));
        }

        if (isInteractive) {
          const btn = itemEl as HTMLButtonElement;
          const filterTarget: SummaryFilterTarget = {
            targetLedgerId: item.targetLedgerId ?? cluster.targetLedgerId,
            targetVariant: item.targetVariant ?? cluster.targetVariant,
          };
          if (item.filterKey && item.filterValue && filterBus) {
            btn.setAttribute("data-filter-key", item.filterKey);
            btn.setAttribute("data-filter-value", item.filterValue);
            btn.setAttribute("aria-pressed", "false");
            filterButtons.push({
              btn,
              key: item.filterKey,
              value: item.filterValue,
              target: filterTarget,
            });
          }
          btn.addEventListener("click", () => {
            if (item.filterKey && item.filterValue && filterBus) {
              filterBus.toggleSummaryFilter(item.filterKey, item.filterValue, filterTarget);
            } else if (item.targetId) {
              store.selectTarget(item.targetId);
            } else if (item.pageId) {
              store.navigatePage(item.pageId);
            }
          });
        }

        itemsRow.appendChild(itemEl);
      }
      clusterEl.appendChild(itemsRow);
    } else {
      const isInteractive = Boolean(
        (cluster.filterKey && cluster.filterValue && filterBus) || cluster.targetId || cluster.pageId
      );
      const bodyEl = isInteractive
        ? el("button", `wb-strip-single is-clickable${clusterStale ? " wb-status-stop is-stale" : ""}`)
        : el("div", `wb-strip-single${clusterStale ? " wb-status-stop is-stale" : ""}`);
      if (isInteractive) (bodyEl as HTMLButtonElement).type = "button";
      if (cluster.targetId) bodyEl.setAttribute("data-wb-target", cluster.targetId);

      bodyEl.appendChild(el("span", "wb-strip-k", cluster.label));
      const valRow = el("div", "wb-strip-val-row");
      if (clusterStale) {
        const g = el("span", "wb-glyph wb-status-stop", "◇");
        g.setAttribute("aria-hidden", "true");
        valRow.appendChild(g);
        valRow.appendChild(el("span", "wb-strip-val wb-tabular", "stale-needs-rerun"));
      } else {
        if (cluster.severityLevel) {
          valRow.appendChild(renderSeverityBars(cluster.severityLevel));
        } else if (cluster.glyph || cluster.tone) {
          const toneCls = cluster.tone ? statusClass(cluster.tone) : "wb-status-neutral";
          const g = el("span", `wb-glyph ${toneCls}`, cluster.glyph ?? statusGlyph(cluster.tone));
          g.setAttribute("aria-hidden", "true");
          valRow.appendChild(g);
        }
        valRow.appendChild(
          el("span", "wb-strip-val wb-tabular", cluster.value !== undefined ? String(cluster.value) : "—")
        );
      }
      bodyEl.appendChild(valRow);

      if (clusterStale) {
        bodyEl.appendChild(el("span", "wb-strip-note", "Stale · commit mismatch — rerun required"));
      } else if (cluster.sublabel) {
        bodyEl.appendChild(el("span", "wb-strip-note", cluster.sublabel));
      }

      if (isInteractive) {
        const btn = bodyEl as HTMLButtonElement;
        const filterTarget: SummaryFilterTarget = {
          targetLedgerId: cluster.targetLedgerId,
          targetVariant: cluster.targetVariant,
        };
        if (cluster.filterKey && cluster.filterValue && filterBus) {
          btn.setAttribute("data-filter-key", cluster.filterKey);
          btn.setAttribute("data-filter-value", cluster.filterValue);
          btn.setAttribute("aria-pressed", "false");
          filterButtons.push({
            btn,
            key: cluster.filterKey,
            value: cluster.filterValue,
            target: filterTarget,
          });
        }
        btn.addEventListener("click", () => {
          if (cluster.filterKey && cluster.filterValue && filterBus) {
            filterBus.toggleSummaryFilter(cluster.filterKey, cluster.filterValue, filterTarget);
          } else if (cluster.targetId) {
            store.selectTarget(cluster.targetId);
          } else if (cluster.pageId) {
            store.navigatePage(cluster.pageId);
          }
        });
      }

      clusterEl.appendChild(bodyEl);
    }

    strip.appendChild(clusterEl);
  }

  if (filterBus && filterButtons.length > 0) {
    const syncFilterBtns = (
      changedLedgerId: string | null,
      activeFilters?: ReadonlyMap<string, string>
    ): void => {
      for (const fb of filterButtons) {
        const resolvedId = filterBus.resolveTargetLedgerId(fb.target);
        if (changedLedgerId && resolvedId && resolvedId !== changedLedgerId) continue;
        const filters =
          changedLedgerId && resolvedId === changedLedgerId && activeFilters
            ? activeFilters
            : filterBus.getTargetFilters(fb.target);
        const active = filters.get(fb.key) === fb.value;
        fb.btn.classList.toggle("is-active", active);
        fb.btn.setAttribute("aria-pressed", String(active));
      }
    };
    syncFilterBtns(null);
    filterBus.subscribeSummary((ledgerId, activeFilters) => {
      syncFilterBtns(ledgerId, activeFilters);
    });
  }

  return strip;
}

/* ── Architectural Sheet Index (kind: "sheet-index") ─────────────────────── */

function readinessGlyph(readiness?: SheetReadiness): { glyph: string; cls: string; title: string } {
  if (readiness === "ready") return { glyph: "●", cls: "is-ready", title: "Ready" };
  if (readiness === "planned") return { glyph: "◌", cls: "is-planned", title: "Planned / Not run" };
  return { glyph: "◑", cls: "is-draft", title: "Draft" };
}

function renderIssueTabChip(
  chip: SheetIndexIssueChip,
  store: WorkbenchStore
): HTMLButtonElement {
  const btn = el(
    "button",
    `wb-iss-chip${chip.severity ? ` ${statusClass(chip.severity)}` : ""}`,
    chip.id
  );
  btn.type = "button";
  btn.setAttribute("data-issue-id", chip.id);
  if (chip.targetId) btn.setAttribute("data-wb-target", chip.targetId);
  btn.title = chip.title ? `${chip.id} — ${chip.title}` : `Inspect ${chip.id}`;
  btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (chip.targetId) {
      store.selectTarget(chip.targetId);
    } else if (chip.pageId) {
      store.navigatePage(chip.pageId);
    } else {
      const issuesPage = store.getActiveRevision().pages.find((p) => p.kind === "issues");
      if (issuesPage) store.navigatePage(issuesPage.pageId);
    }
  });
  return btn;
}

export function renderSheetIndex(
  indexSpec: SheetIndexSpec | undefined,
  fallbackGroups: SheetIndexGroup[] | undefined,
  revision: RevisionData,
  store: WorkbenchStore
): HTMLElement {
  const rawGroups = indexSpec?.groups ?? fallbackGroups;
  const groups: SheetIndexGroup[] =
    rawGroups && rawGroups.length > 0
      ? rawGroups
      : (() => {
          const designEntries = revision.pages
            .filter((p) => p.kind === "design")
            .map((p, i) => ({
              pageId: p.pageId,
              pageCode: p.pageCode ?? `D${i + 1}`,
              title: p.title,
              readiness: (p.status?.toLowerCase() === "ready" ? "ready" : "draft") as SheetReadiness,
              sections: p.sections.map((s, si) => ({
                sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
                title: s.title,
                sectionId: s.id,
                targetId: s.targetId,
              })),
            }));
          const discussionEntries = revision.pages
            .filter((p) => p.kind === "discussion")
            .map((p) => ({
              pageId: p.pageId,
              pageCode: p.pageCode ?? "C",
              title: p.title,
              readiness: (p.status?.toLowerCase() === "ready" ? "ready" : "draft") as SheetReadiness,
              sections: p.sections.map((s, si) => ({
                sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
                title: s.title,
                sectionId: s.id,
                targetId: s.targetId,
              })),
            }));
          const deliveryEntries = revision.pages
            .filter((p) => p.kind === "plan" || p.kind === "results" || p.kind === "verification")
            .map((p) => ({
              pageId: p.pageId,
              pageCode: p.pageCode ?? (p.kind === "plan" ? "P" : p.kind === "results" ? "R" : "V"),
              title: p.title,
              readiness: (p.status?.toLowerCase() === "ready" ? "ready" : "draft") as SheetReadiness,
              sections: p.sections.map((s, si) => ({
                sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
                title: s.title,
                sectionId: s.id,
                targetId: s.targetId,
              })),
            }));
          const issueEntries = revision.pages
            .filter((p) => p.kind === "issues")
            .map((p) => ({
              pageId: p.pageId,
              pageCode: p.pageCode ?? "I",
              title: p.title,
              readiness: (p.status?.toLowerCase() === "ready" ? "ready" : "draft") as SheetReadiness,
              sections: p.sections.map((s, si) => ({
                sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
                title: s.title,
                sectionId: s.id,
                targetId: s.targetId,
              })),
            }));
          const topicEntries = revision.pages
            .filter((p) => p.kind === "topic")
            .map((p, idx) => ({
              pageId: p.pageId,
              pageCode: p.pageCode ?? `T${idx + 1}`,
              title: p.title,
              readiness: (p.status?.toLowerCase() === "ready" ? "ready" : "draft") as SheetReadiness,
              sections: p.sections.map((s, si) => ({
                sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
                title: s.title,
                sectionId: s.id,
                targetId: s.targetId,
              })),
            }));
          const derived: SheetIndexGroup[] = [];
          if (topicEntries.length > 0) derived.push({ label: "TOPICS", entries: topicEntries });
          if (designEntries.length > 0) derived.push({ label: "DESIGN", entries: designEntries });
          if (discussionEntries.length > 0) derived.push({ label: "DISCUSSION", entries: discussionEntries });
          if (deliveryEntries.length > 0) derived.push({ label: "DELIVERY", entries: deliveryEntries });
          if (issueEntries.length > 0) derived.push({ label: "ISSUES", entries: issueEntries });
          return derived;
        })();

  const grid = el("div", "wb-index-grid");
  const verificationStale = isRevisionVerificationStale(revision);

  for (const group of groups) {
    const col = el("div", "wb-index-col");
    col.appendChild(el("div", "wb-index-group-h", group.label));

    const list = el("div", "wb-index-entries");
    for (const entry of group.entries) {
      const entryPage = revision.pages.find((p) => p.pageId === entry.pageId);
      const isVerificationEntry =
        entryPage?.kind === "results" ||
        entryPage?.kind === "verification" ||
        entry.pageId === "results" ||
        entry.pageId === "verification";
      const entryStale = verificationStale && isVerificationEntry;

      const card = el(
        "div",
        `wb-index-entry${entryStale ? " wb-status-stop is-stale" : ""}`
      );
      card.setAttribute("data-index-page", entry.pageId);
      if (entryStale) card.setAttribute("data-wb-stale", "true");

      const head = el("div", "wb-index-entry-head");
      head.appendChild(el("span", "wb-sno wb-index-code wb-tabular", entry.pageCode));

      const pageLink = el("button", "wb-index-page-link", entry.title);
      pageLink.type = "button";
      if (entryStale) {
        pageLink.setAttribute("aria-label", `${entry.title} — stale-needs-rerun (rerun required)`);
      }
      pageLink.addEventListener("click", () => store.navigatePage(entry.pageId));
      head.appendChild(pageLink);

      if (entryStale) {
        const staleLabel = "stale-needs-rerun (rerun required)";
        const glyphEl = el("span", "wb-readiness-glyph is-stale wb-status-stop", "◇");
        glyphEl.title = staleLabel;
        glyphEl.setAttribute("aria-label", staleLabel);
        head.appendChild(glyphEl);
      } else {
        const rg = readinessGlyph(entry.readiness);
        const glyphEl = el("span", `wb-readiness-glyph ${rg.cls}`, rg.glyph);
        glyphEl.title = rg.title;
        glyphEl.setAttribute("aria-label", rg.title);
        head.appendChild(glyphEl);
      }

      if (entry.issueChips && entry.issueChips.length > 0) {
        const chipRow = el("span", "wb-index-chips");
        for (const ic of entry.issueChips) {
          chipRow.appendChild(renderIssueTabChip(ic, store));
        }
        head.appendChild(chipRow);
      }

      card.appendChild(head);

      if (entryStale) {
        const staleSummary = el(
          "p",
          "wb-index-summary wb-status-stop",
          "stale-needs-rerun — verification commit mismatch (rerun required)"
        );
        staleSummary.setAttribute("data-wb-stale", "true");
        card.appendChild(staleSummary);
      } else if (entry.summary) {
        card.appendChild(elRich("p", "wb-index-summary", entry.summary));
      }

      if (entry.sections && entry.sections.length > 0) {
        const secList = el("ul", "wb-index-sections");
        for (const sref of entry.sections) {
          const li = el("li", "wb-index-sec-row");
          const secBtn = el("button", "wb-index-sec-link");
          secBtn.type = "button";
          secBtn.appendChild(el("span", "wb-sno wb-tabular", sref.sheetNo));
          secBtn.appendChild(el("span", "wb-index-sec-title", sref.title));
          secBtn.addEventListener("click", () => {
            if (sref.targetId && revision.targets[sref.targetId]) {
              store.selectTarget(sref.targetId);
            } else {
              store.navigatePage(entry.pageId, sref.sectionId ?? null);
            }
          });
          li.appendChild(secBtn);

          if (sref.issueChips && sref.issueChips.length > 0) {
            const sChips = el("span", "wb-index-chips");
            for (const ic of sref.issueChips) {
              sChips.appendChild(renderIssueTabChip(ic, store));
            }
            li.appendChild(sChips);
          }

          secList.appendChild(li);
        }
        card.appendChild(secList);
      }

      list.appendChild(card);
    }

    col.appendChild(list);
    grid.appendChild(col);
  }

  return grid;
}

export function renderOverviewSummary(
  revision: RevisionData,
  store: WorkbenchStore,
  options?: { hideDeltaTitle?: boolean; sectionTitle?: string }
): HTMLElement {
  const wrap = el("div", "wb-overview-grid");
  const summary = revision.summary;
  const verificationStale = isRevisionVerificationStale(revision);
  const referencesVerification = (fields: {
    id?: string;
    label?: string;
    value?: string;
    note?: string;
    summary?: string;
    pageId?: string;
    targetId?: string;
  }): boolean => referencesVerificationData(revision, fields);

  // Note: Pinned Original Goal is now rendered as a crisp 1-line GOAL row inside
  // the overview opening .wb-sheet Title Block to eliminate prose card bloat.

  // 1. Highlights strip (v1 backward compatibility)
  if (summary.highlights && summary.highlights.length > 0) {
    const strip = el("div", "wb-metrics-strip");
    for (const h of summary.highlights) {
      const staleCard = verificationStale && referencesVerification(h);
      const toneClass = statusClass(staleCard ? "stale-needs-rerun" : h.tone);
      const item = el("button", `wb-metric-card ${toneClass}`);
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

  // 2. Delta since previous revision
  if (summary.delta && summary.delta.length > 0) {
    const deltaCard = el("div", "wb-delta-block");
    const deltaTitle = summary.deltaSinceRev ? `Changes since ${summary.deltaSinceRev}` : "Recent changes";
    const hasOtherSummaryBlocks = Boolean(
      (summary.highlights && summary.highlights.length > 0) ||
        (summary.readiness && summary.readiness.length > 0)
    );
    const normSecTitle = (options?.sectionTitle ?? "").trim().toLowerCase();
    const suppressDeltaTitle =
      Boolean(options?.hideDeltaTitle) ||
      (normSecTitle.length > 0 &&
        (!hasOtherSummaryBlocks ||
          normSecTitle === deltaTitle.toLowerCase() ||
          normSecTitle.startsWith("changes since ") ||
          normSecTitle === "recent changes"));
    const dh = el("div", "wb-card-header");
    if (!suppressDeltaTitle) {
      dh.appendChild(el("h3", "wb-card-title", deltaTitle));
    }
    dh.appendChild(el("span", "wb-badge wb-status-neutral wb-tabular", `${summary.delta.length} changes`));
    deltaCard.appendChild(dh);

    const list = el("ul", "wb-delta-list");
    for (const item of summary.delta) {
      const li = el("li", "wb-delta-item");
      if (item.targetId) li.setAttribute("data-wb-target", item.targetId);
      const badge = renderStatusBadge(item.kind ?? "changed", item.kind ?? "neutral");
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

  // 3. Readiness across products/domains
  if (summary.readiness && summary.readiness.length > 0) {
    const readyCard = el("div", "wb-readiness-block");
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
        renderStatusBadge(
          staleReadiness ? "stale-needs-rerun" : `${r.readyCount}/${r.totalCount} (${pct}%)`,
          effectiveStatus,
          "wb-tabular"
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

  // 4. Auto-aggregated Pending Decision Gates & Blockers jump panel
  const openGates: Array<{ pageId: string; gate: DecisionGateSpec }> = [];
  const blockers: Array<{ pageId: string; row: LedgerRow }> = [];
  for (const page of revision.pages) {
    for (const section of page.sections) {
      if (section.kind === "decision-gate" && section.gate.disposition === "open") {
        openGates.push({ pageId: page.pageId, gate: section.gate });
      }
      if (
        section.kind === "ledger" &&
        (section.ledger.variant === "issues" || section.ledger.variant === "risks")
      ) {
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
      const card = el("div", "wb-jump-block");
      const h = el("div", "wb-card-header");
      h.appendChild(el("h3", "wb-card-title", "Open Decisions"));
      h.appendChild(renderStatusBadge(String(openGates.length), "wait", "wb-tabular"));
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
      const card = el("div", "wb-jump-block");
      const h = el("div", "wb-card-header");
      h.appendChild(el("h3", "wb-card-title", "Active Blockers"));
      h.appendChild(renderStatusBadge(String(blockers.length), "stop", "wb-tabular"));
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
  store: WorkbenchStore,
  options?: { hasSheetInspect?: boolean }
): HTMLElement {
  const card = el("div", "wb-view wb-decision-card");
  card.setAttribute("data-wb-target", gate.targetId);

  const optIdOf = (opt: DecisionGateSpec["options"][number]): string =>
    opt.optionId || opt.id || "";
  const isLocked = gate.disposition === "locked" || gate.disposition === "accepted";
  const isOverturned = gate.disposition === "overturned";
  const bannerStateClass = isLocked
    ? "is-locked"
    : isOverturned
      ? "is-overturned"
      : "is-open";
  const questionText = gate.question ?? gate.prompt;
  const chosenOption = gate.selectedOptionId
    ? gate.options.find((o) => optIdOf(o) === gate.selectedOptionId)
    : undefined;
  const hasRationale = typeof gate.rationale === "string" && gate.rationale.trim().length > 0;
  const hasDecisionSource =
    typeof gate.decisionSource === "string" && gate.decisionSource.trim().length > 0;
  const missingLockedFields: string[] = [];
  if (isLocked) {
    if (!chosenOption) missingLockedFields.push("selectedOptionId");
    if (!hasRationale) missingLockedFields.push("rationale");
    if (!hasDecisionSource) missingLockedFields.push("decisionSource");
  }
  const isIncompleteLocked = isLocked && missingLockedFields.length > 0;
  const effectiveBannerStateClass = isIncompleteLocked
    ? "is-incomplete wb-status-wait"
    : bannerStateClass;

  // 1. Prominent Outcome / Question Banner (.wb-decision-outcome-banner)
  const banner = el("div", `wb-decision-outcome-banner ${effectiveBannerStateClass}`);
  if (isIncompleteLocked) banner.setAttribute("data-wb-incomplete", "true");
  const bannerMain = el("div", "wb-decision-outcome-main");
  const bannerHead = el("div", "wb-decision-outcome-head");

  if (isIncompleteLocked) {
    bannerHead.appendChild(renderStatusBadge("gate-incomplete", "wait"));
    bannerHead.appendChild(
      el(
        "strong",
        "wb-decision-outcome-title",
        `· Incomplete decision record (missing ${missingLockedFields.join(", ")})`
      )
    );
    if (hasDecisionSource && gate.decisionSource) {
      bannerHead.appendChild(
        el("span", "wb-decision-outcome-meta wb-decision-source", gate.decisionSource)
      );
    }
  } else if (isLocked) {
    bannerHead.appendChild(renderStatusBadge("Locked", "locked"));
    if (chosenOption) {
      bannerHead.appendChild(
        el("strong", "wb-decision-outcome-title wb-decision-chosen-label", `· ${chosenOption.label}`)
      );
    }
    if (hasDecisionSource && gate.decisionSource) {
      bannerHead.appendChild(
        el("span", "wb-decision-outcome-meta wb-decision-source", gate.decisionSource)
      );
    }
  } else if (isOverturned) {
    bannerHead.appendChild(renderStatusBadge("Overturned", "overturned"));
    if (hasDecisionSource && gate.decisionSource) {
      bannerHead.appendChild(
        el("span", "wb-decision-outcome-meta wb-decision-source", gate.decisionSource)
      );
    }
  } else {
    bannerHead.appendChild(renderStatusBadge("Open Decision", "open"));
  }
  bannerMain.appendChild(bannerHead);

  const isSettledLocked = isLocked && !isIncompleteLocked;
  if (isLocked && hasRationale && gate.rationale) {
    bannerMain.appendChild(
      elRich("p", "wb-decision-outcome-rationale wb-decision-rationale-lead", gate.rationale)
    );
    if (!isSettledLocked && questionText) {
      bannerMain.appendChild(elRich("p", "wb-decision-prompt", questionText));
    }
  } else if (questionText) {
    bannerMain.appendChild(elRich("p", "wb-decision-prompt", questionText));
  }
  banner.appendChild(bannerMain);

  const bannerActions = el("div", "wb-decision-outcome-actions");
  if (gate.affectedRefs && gate.affectedRefs.length > 0) {
    const refsWrap = el("div", "wb-decision-ref-row wb-decision-refs");
    for (const ref of gate.affectedRefs) {
      const refBtn = el(
        "button",
        "wb-decision-ref-chip",
        `${ref.code} ${ref.label} ↗`
      );
      refBtn.type = "button";
      refBtn.setAttribute("data-wb-ref-target", ref.targetId);
      refBtn.addEventListener("click", () => {
        if (ref.targetId) store.selectTarget(ref.targetId);
        else if (ref.pageId) store.navigatePage(ref.pageId);
      });
      refsWrap.appendChild(refBtn);
    }
    bannerActions.appendChild(refsWrap);
  }

  if (!options?.hasSheetInspect) {
    const inspectBtn = el("button", "wb-btn wb-btn-ghost", "Inspect Decision");
    inspectBtn.type = "button";
    inspectBtn.addEventListener("click", () => store.selectTarget(gate.targetId));
    bannerActions.appendChild(inspectBtn);
  }
  if (bannerActions.children.length > 0) {
    banner.appendChild(bannerActions);
  }
  card.appendChild(banner);

  // For settled (locked/accepted) decisions, collapse compared options & historical detail inside <details>
  let detailHost: HTMLElement = card;
  if (isSettledLocked) {
    const details = document.createElement("details");
    details.className = "wb-decision-details";
    const selectedTid = store.getState().selectedTargetId;
    if (
      selectedTid &&
      gate.options.some((o) => o.targetId && o.targetId === selectedTid)
    ) {
      details.open = true;
    }
    const summary = document.createElement("summary");
    summary.className = "wb-decision-details-summary";
    summary.textContent = "View compared options";
    details.appendChild(summary);
    const detailsBody = el("div", "wb-decision-details-body");
    details.appendChild(detailsBody);
    card.appendChild(details);
    detailHost = detailsBody;
  }

  // 2. Equal-Width Option Cards (.wb-option-card)
  const optionsGrid = el("div", "wb-decision-options");
  for (const opt of gate.options) {
    const oid = optIdOf(opt);
    const isChosen = Boolean(gate.selectedOptionId && oid === gate.selectedOptionId);
    const isRec = Boolean(opt.recommended || (gate.recommendedOptionId && oid === gate.recommendedOptionId));
    const col = el(
      "div",
      `wb-decision-option wb-option-card${isChosen ? " is-chosen" : ""}${isRec ? " is-recommended" : ""}`
    );
    if (opt.targetId) col.setAttribute("data-wb-target", opt.targetId);

    const optHeader = el("div", "wb-decision-option-header");
    const optTitleGroup = el("div", "wb-decision-option-title-wrap");
    if (opt.brandIcon) {
      optTitleGroup.appendChild(renderInlineBrandIcon(opt.brandIcon, 16));
    }
    optTitleGroup.appendChild(el("h4", "wb-decision-option-title", opt.label));
    optHeader.appendChild(optTitleGroup);
    if (isChosen) {
      optHeader.appendChild(renderStatusBadge("Chosen", "ok"));
    } else if (isRec) {
      optHeader.appendChild(renderStatusBadge("Recommended", "ok"));
    }
    col.appendChild(optHeader);

    // Visual-first preview slot: render SVG topology cleanly in framed monochrome viewport ABOVE Pros/Cons
    const optSvg = opt.previewSvg ?? opt.optionSvg;
    if (optSvg) {
      const viewport = el("div", "wb-decision-viewport");
      const preview = el("div", "wb-decision-svg-preview");
      preview.innerHTML = optSvg;
      viewport.appendChild(preview);
      col.appendChild(viewport);
    }

    if (opt.summary) {
      col.appendChild(elRich("p", "wb-decision-option-summary", opt.summary));
    }

    if (opt.previewCode) {
      col.appendChild(
        renderCodePane(opt.previewCode, opt.previewLanguage ?? "json")
      );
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
    const commentBtn = el("button", "wb-btn wb-btn-ghost", "Comment on Option");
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
  detailHost.appendChild(optionsGrid);

  // 3. Criterion Comparison Matrix (.wb-decision-criteria-wrap / .wb-decision-criteria-table)
  if (gate.criteriaMatrix && gate.criteriaMatrix.length > 0) {
    const cWrap = el("div", "wb-decision-criteria-wrap");
    const cTable = el("table", "wb-data-table wb-decision-criteria-table");
    const thead = document.createElement("thead");
    const htr = document.createElement("tr");
    htr.appendChild(el("th", "", "Criterion"));
    for (const opt of gate.options) {
      htr.appendChild(el("th", "", opt.label));
    }
    thead.appendChild(htr);
    cTable.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const crow of gate.criteriaMatrix) {
      const tr = document.createElement("tr");
      tr.appendChild(el("td", "wb-criteria-name", crow.criterion));
      const rowValues =
        crow && typeof crow.values === "object" && crow.values !== null ? crow.values : {};
      for (const opt of gate.options) {
        const oid = optIdOf(opt);
        const isWinner = Boolean(crow.winnerOptionId && crow.winnerOptionId === oid);
        const val = rowValues[oid] ?? "—";
        const td = el("td", isWinner ? "is-winner" : "", val);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    cTable.appendChild(tbody);
    cWrap.appendChild(cTable);
    detailHost.appendChild(cWrap);
  }

  // 4. Rationale & Revisit-If Meta Split (.wb-decision-meta-split)
  // For locked decisions where rationale is already led in the outcome banner, omit duplicate bottom Rationale cell.
  const hasReversal =
    typeof gate.reversalEvidence === "string" && gate.reversalEvidence.trim().length > 0;
  const showBottomRationale = hasRationale && !isLocked;
  if (showBottomRationale || hasReversal) {
    const split = el("div", "wb-decision-meta-split");
    if (showBottomRationale && gate.rationale) {
      const ratCol = el("div", "wb-decision-meta-cell wb-decision-rationale");
      ratCol.appendChild(el("strong", "wb-decision-meta-label", "Rationale"));
      ratCol.appendChild(elRich("p", "wb-decision-meta-body", gate.rationale));
      split.appendChild(ratCol);
    }
    if (hasReversal && gate.reversalEvidence) {
      const revCol = el("div", "wb-decision-meta-cell wb-decision-reversal");
      revCol.appendChild(el("strong", "wb-decision-meta-label", "Revisit if"));
      revCol.appendChild(elRich("p", "wb-decision-meta-body", gate.reversalEvidence));
      split.appendChild(revCol);
    }
    detailHost.appendChild(split);
  }

  // 5. Participant Stances Strip
  if (gate.stances && gate.stances.length > 0) {
    const stancesBox = el("div", "wb-decision-stances");
    stancesBox.appendChild(el("h4", "wb-subheading", "Participant Stances"));
    const list = el("div", "wb-stances-list");
    for (const st of gate.stances) {
      const row = el("div", "wb-stance-row");
      const head = el("div", "wb-stance-head");
      head.appendChild(el("strong", "", st.participant));
      const stanceAgent = formatAgentAttribution(st.agent);
      if (stanceAgent) {
        head.appendChild(el("span", "wb-row-meta", stanceAgent));
      } else if (st.role) {
        head.appendChild(el("span", "wb-row-meta", st.role));
      }
      if (st.prefersOptionId) {
        const matched = gate.options.find((o) => optIdOf(o) === st.prefersOptionId);
        head.appendChild(
          el("span", "wb-badge wb-status-neutral", `prefers ${matched?.label ?? st.prefersOptionId}`)
        );
      }
      if (st.provenance) head.appendChild(renderProvenanceStamp(st.provenance));
      row.append(head, elRich("p", "wb-stance-note", st.note));
      list.appendChild(row);
    }
    stancesBox.appendChild(list);
    detailHost.appendChild(stancesBox);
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
  store: WorkbenchStore,
  options?: { hideTitle?: boolean; hasSheetInspect?: boolean }
): HTMLElement {
  const panel = el("div", "wb-view wb-parity-panel");
  if (parity.targetId) panel.setAttribute("data-wb-target", parity.targetId);

  const header = el("div", "wb-view-header");
  if (!options?.hideTitle) {
    header.appendChild(el("h3", "wb-card-title", parity.title));
  }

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
            : activeView === "prose"
              ? (parity.afterCode ?? parity.code ?? "")
              : (parity.code ?? parity.afterCode ?? "");

    if (rawCode.trim().length > 0) {
      codeSlot.hidden = false;
      split.classList.remove("is-single-pane");
      codeSlot.appendChild(
        renderCodePane(rawCode, parity.language, {
          sourcePath: parity.sourcePath,
          sourceLine: parity.sourceLine,
        })
      );
    } else {
      codeSlot.hidden = true;
      split.classList.add("is-single-pane");
    }
  };

  let btnBefore: HTMLButtonElement | null = null;
  let btnAfter: HTMLButtonElement | null = null;
  let btnProse: HTMLButtonElement | null = null;

  const syncButtons = (): void => {
    if (btnBefore) {
      const isBefore = activeView === "before";
      btnBefore.className = isBefore ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
      btnBefore.setAttribute("aria-pressed", String(isBefore));
    }
    if (btnAfter) {
      const isAfter = activeView === "after";
      btnAfter.className = isAfter ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
      btnAfter.setAttribute("aria-pressed", String(isAfter));
    }
    if (btnProse) {
      const isProse = activeView === "prose";
      btnProse.className = isProse ? "wb-btn wb-btn-primary" : "wb-btn wb-btn-ghost";
      btnProse.setAttribute("aria-pressed", String(isProse));
    }
  };

  if (hasBeforeAfter) {
    btnBefore = el("button", "wb-btn wb-btn-ghost", parity.beforeLabel ?? "Before");
    btnBefore.type = "button";
    btnAfter = el("button", "wb-btn wb-btn-ghost", parity.afterLabel ?? "After");
    btnAfter.type = "button";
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
    btnProse = el("button", "wb-btn wb-btn-ghost", "Prose Diff");
    btnProse.type = "button";
    btnProse.addEventListener("click", () => {
      activeView = activeView === "prose" ? "after" : "prose";
      syncButtons();
      renderParityContents();
    });
    controlsRight.appendChild(btnProse);
  }

  syncButtons();

  if (parity.targetId && !options?.hasSheetInspect) {
    const inspectBtn = el("button", "wb-btn wb-btn-ghost", "Inspect");
    inspectBtn.type = "button";
    inspectBtn.addEventListener("click", () => store.selectTarget(parity.targetId!));
    controlsRight.appendChild(inspectBtn);
  }

  if (controlsRight.children.length > 0) {
    header.appendChild(controlsRight);
  }
  if (header.children.length > 0) {
    panel.appendChild(header);
  }
  panel.appendChild(split);
  renderParityContents();
  return panel;
}

/* ── Asset Specimen Grid ─────────────────────────────────────────────────── */

export function renderAssetSpecimenGrid(
  grid: SpecimenGridSpec,
  store: WorkbenchStore,
  options?: { hideTitle?: boolean }
): HTMLElement {
  const root = el("div", "wb-view wb-specimen-grid");
  if (grid.targetId) root.setAttribute("data-wb-target", grid.targetId);

  let activeGround: SpecimenGround = grid.defaultGround ?? "light";
  let mode25D = false;
  let activeTab: string = grid.tiers[0]?.tierId ?? "runtime";

  const header = el("div", "wb-view-header");
  if (!options?.hideTitle) {
    header.appendChild(el("h3", "wb-card-title", grid.title));
  }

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
          const rtBadgeWrap = el("span", "wb-runtime-badge");
          const rtIco = createRuntimeIcon(
            variant.runtime,
            14,
            variant.provenance?.runtime ?? variant.provenance?.model
          );
          if (rtIco) rtBadgeWrap.appendChild(rtIco);
          rtBadgeWrap.appendChild(el("span", "wb-badge wb-status-neutral", variant.runtime));
          top.appendChild(rtBadgeWrap);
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
          const harvestBtn = el("button", "wb-btn wb-btn-ghost", "Report a difference");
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

      const harvestBtn = el("button", "wb-btn wb-btn-ghost", "Report a difference");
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
  store: WorkbenchStore,
  sectionTitle?: string
): TaskGraphHandle {
  const root = el("div", "wb-view wb-dag-stage");
  if (graph.targetId) root.setAttribute("data-wb-target", graph.targetId);

  const planningMode = graph.planningMode ?? page.planningMode ?? "planned";
  const suppressInnerTitle = Boolean(
    sectionTitle &&
      (sectionTitle.trim().length > 0 ||
        graph.title.trim().toLowerCase() === sectionTitle.trim().toLowerCase())
  );

  // Graceful skipped-cowork mode: never fabricate tasks; if tasks exist, render them under Direct Execution!
  if (planningMode === "skipped-cowork" && graph.tasks.length === 0) {
    const header = el("div", "wb-view-header");
    if (!suppressInnerTitle) {
      header.appendChild(el("h3", "wb-card-title", graph.title));
    }
    header.appendChild(renderStatusBadge("Direct Execution", "neutral"));
    root.appendChild(header);

    const contract = graph.topicContract ?? page.topicContract;
    const box = el("div", "wb-topic-contract");
    box.appendChild(
      el(
        "p",
        "wb-contract-banner",
        "Direct execution without a separate planning phase. Showing the recorded topic contract."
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

  // Segmented semantic progress bar + single concise .wb-plan-focus-bar
  const doneCount =
    graph.goalProgress?.completed ?? graph.tasks.filter((t) => t.status === "done").length;
  const inProgressCount = graph.tasks.filter((t) => t.status === "in-progress").length;
  const blockedCount = graph.tasks.filter((t) => t.status === "blocked").length;
  const totalCount = graph.goalProgress?.total ?? graph.tasks.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const allDone = totalCount > 0 && doneCount >= totalCount;

  // Compute topological wave depth (same dependsOn wave order as buildTaskDagSpec)
  const taskById = new Map<string, TaskNodeSpec>(graph.tasks.map((t) => [t.taskId, t]));
  const waveMemo = new Map<string, number>();
  const visitingWave = new Set<string>();
  const getWaveDepth = (taskId: string): number => {
    const cached = waveMemo.get(taskId);
    if (cached !== undefined) return cached;
    if (visitingWave.has(taskId)) return 0;
    visitingWave.add(taskId);
    const t = taskById.get(taskId);
    let depth = 0;
    if (t && t.dependsOn.length > 0) {
      for (const depId of t.dependsOn) {
        if (taskById.has(depId)) {
          depth = Math.max(depth, getWaveDepth(depId) + 1);
        }
      }
    }
    visitingWave.delete(taskId);
    waveMemo.set(taskId, depth);
    return depth;
  };
  const topoTasks = graph.tasks
    .map((task, idx) => ({ task, idx, wave: getWaveDepth(task.taskId) }))
    .sort((a, b) => (a.wave !== b.wave ? a.wave - b.wave : a.idx - b.idx))
    .map((entry) => entry.task);

  const activeTask = topoTasks.find((t) => t.status === "in-progress");
  const blockedTask = topoTasks.find((t) => t.status === "blocked");
  const queuedTasks = topoTasks.filter((t) => t.status === "queued");
  const readyNextTask = queuedTasks.find((t) =>
    t.dependsOn.every((depId) => {
      const dep = taskById.get(depId);
      return dep !== undefined && dep.status === "done";
    })
  );
  const focusSuffix = activeTask
    ? `Active: ${activeTask.taskId} ${activeTask.title}`
    : blockedTask
      ? `Blocked: ${blockedTask.taskId} ${blockedTask.title}`
      : readyNextTask
        ? `Next: ${readyNextTask.taskId} ${readyNextTask.title}`
        : queuedTasks.length > 0
          ? `Waiting: ${queuedTasks.length} queued ${queuedTasks.length === 1 ? "task awaits" : "tasks await"} unfinished prerequisites`
          : allDone
            ? "All tasks complete"
            : "";

  const focusBar = el("div", "wb-plan-focus-bar");
  const focusLeft = el("div", "wb-dag-header-left");
  if (!suppressInnerTitle) {
    focusLeft.appendChild(el("h3", "wb-card-title", graph.title));
  }
  if (planningMode === "skipped-cowork") {
    focusLeft.appendChild(renderStatusBadge("Direct Execution", "neutral"));
  }
  focusLeft.appendChild(
    renderStatusBadge(
      `${doneCount} / ${totalCount} done (${pct}%)`,
      allDone ? "done" : blockedCount > 0 ? "blocked" : "in-progress",
      "wb-tabular"
    )
  );
  if (focusSuffix) {
    focusLeft.appendChild(el("span", "wb-plan-focus-text", `· ${focusSuffix}`));
  }
  focusBar.appendChild(focusLeft);
  if (graph.asOfCommit) {
    const commitNote = el(
      "span",
      "wb-row-meta wb-tabular",
      `as of @${graph.asOfCommit.slice(0, 8)}${graph.asOfAt ? ` · ${graph.asOfAt.slice(0, 10)}` : ""}`
    );
    focusBar.appendChild(commitNote);
  }
  root.appendChild(focusBar);

  const track = el("div", "wb-progress-track wb-dag-progress");
  const segOkW = totalCount > 0 ? Math.min(100, (doneCount / totalCount) * 100) : 0;
  const segWaitW = totalCount > 0 ? Math.min(100 - segOkW, (inProgressCount / totalCount) * 100) : 0;
  const segStopW = totalCount > 0 ? Math.min(100 - segOkW - segWaitW, (blockedCount / totalCount) * 100) : 0;
  if (segOkW > 0) {
    const segOk = el("div", "wb-progress-seg wb-progress-seg-ok wb-status-ok");
    segOk.style.width = `${segOkW}%`;
    track.appendChild(segOk);
  }
  if (segWaitW > 0) {
    const segWait = el("div", "wb-progress-seg wb-progress-seg-wait wb-status-wait");
    segWait.style.width = `${segWaitW}%`;
    track.appendChild(segWait);
  }
  if (segStopW > 0) {
    const segStop = el("div", "wb-progress-seg wb-progress-seg-stop wb-status-stop");
    segStop.style.width = `${segStopW}%`;
    track.appendChild(segStop);
  }
  root.appendChild(track);

  let selectedTaskId: string | null = null;
  const taskByTarget = new Map<string, TaskNodeSpec>(graph.tasks.map((t) => [t.targetId, t]));
  const rowByTaskId = new Map<string, HTMLTableRowElement>();

  const syncMatrixHighlight = (): void => {
    for (const [tid, tr] of rowByTaskId.entries()) {
      tr.classList.toggle("is-selected", tid === selectedTaskId);
    }
  };

  // 1. Interactive SVG DAG via svg-diagram.ts (pure task-first topological layout)
  const dagSpec = buildTaskDagSpec(graph);
  const dagHandle: FigureStageHandle = createInteractiveFigureStage(dagSpec, {
    selectedTargetId: store.getState().selectedTargetId,
    hideTitle: true,
    onSelectTarget: (targetId) => {
      const task = taskByTarget.get(targetId);
      if (task) {
        selectedTaskId = task.taskId;
        syncMatrixHighlight();
      }
      store.selectTarget(targetId);
    },
  });
  root.appendChild(dagHandle.element);

  // 2. Full-width keyboard-accessible delivery matrix (Inspector owns full provenance & spec detail)
  const hasMilestones = Boolean(
    graph.milestones &&
      graph.milestones.length > 0 &&
      graph.tasks.some((t) => Boolean(t.milestoneId))
  );
  const tableWrap = el("div", "wb-table-scroll wb-dag-matrix-wrap");
  const table = el("table", "wb-data-table wb-delivery-matrix");
  table.setAttribute("aria-label", graph.title);
  const thead = document.createElement("thead");
  const hrow = document.createElement("tr");
  const headers = hasMilestones
    ? ["Task", "Milestone", "Status", "Depends On", "Agent", "Commit"]
    : ["Task", "Status", "Depends On", "Agent", "Commit"];
  for (const col of headers) {
    hrow.appendChild(el("th", "", col));
  }
  thead.appendChild(hrow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  const msLabels = new Map((graph.milestones ?? []).map((m) => [m.milestoneId, m.label]));

  const selectTaskRow = (task: TaskNodeSpec, alsoInspect: boolean): void => {
    selectedTaskId = task.taskId;
    dagHandle.setSelectedTarget(task.targetId);
    syncMatrixHighlight();
    if (alsoInspect) {
      store.selectTarget(task.targetId);
    }
  };

  graph.tasks.forEach((task, idx) => {
    const tr = el("tr", "wb-matrix-row");
    tr.tabIndex = 0;
    tr.setAttribute("data-wb-target", task.targetId);
    tr.setAttribute("data-task-status", task.status);
    const titleTd = el("td", "wb-matrix-title");
    titleTd.appendChild(document.createTextNode(`${task.taskId} · ${task.title}`));
    tr.appendChild(titleTd);
    if (hasMilestones) {
      const msId = task.milestoneId ?? "";
      tr.appendChild(el("td", "", (msId ? msLabels.get(msId) ?? msId : "—")));
    }

    const statusTd = el("td");
    const taskStatusLabel =
      task.status === "done"
        ? "Complete"
        : task.status === "in-progress"
          ? "In progress"
          : task.status === "queued"
            ? "Planned"
            : task.status === "blocked"
              ? "Blocked"
              : task.status;
    statusTd.appendChild(renderStatusBadge(taskStatusLabel, task.status));
    tr.appendChild(statusTd);

    tr.appendChild(
      el("td", "wb-mono-cell", task.dependsOn.length > 0 ? task.dependsOn.join(", ") : "—")
    );
    const agentText = formatAgentAttribution(task.agent, task.owner);
    const agentTd = el("td", "wb-row-meta-cell");
    const taskRtIco = createRuntimeIcon(
      task.agent?.runtime ?? task.provenance?.runtime,
      14,
      task.agent?.model ?? task.provenance?.model ?? task.owner
    );
    if (taskRtIco) {
      const cellInner = el("span", "wb-agent-cell");
      cellInner.appendChild(taskRtIco);
      cellInner.appendChild(el("span", "", agentText || "—"));
      agentTd.appendChild(cellInner);
    } else {
      agentTd.textContent = agentText || "—";
    }
    tr.appendChild(agentTd);

    const commitTd = el("td", "wb-mono-cell wb-tabular");
    if (task.receiptCommit) {
      const shortHash = task.receiptCommit.slice(0, 8);
      const shortDate = task.receiptAt ? ` · ${task.receiptAt.slice(0, 10)}` : "";
      commitTd.textContent = `${shortHash}${shortDate}`;
    } else if (task.receiptAt) {
      commitTd.textContent = task.receiptAt.slice(0, 10);
    } else {
      commitTd.textContent = "—";
    }
    tr.appendChild(commitTd);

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
  root.appendChild(tableWrap);
  syncMatrixHighlight();

  return {
    element: root,
    setSelectedTarget(targetId: string | null) {
      dagHandle.setSelectedTarget(targetId);
      if (targetId && taskByTarget.has(targetId)) {
        selectedTaskId = taskByTarget.get(targetId)!.taskId;
      } else if (!targetId) {
        selectedTaskId = null;
      }
      syncMatrixHighlight();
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
  store: WorkbenchStore,
  filterBus?: StageFilterBus,
  sectionId?: string,
  options?: { hideTitle?: boolean }
): HTMLElement {
  const root = el("div", "wb-view wb-ledger-table wb-table-wrap");
  root.setAttribute("data-ledger-id", ledger.ledgerId);
  if (ledger.targetId) root.setAttribute("data-wb-target", ledger.targetId);

  const revCommit = revision.commit?.trim() ?? "";
  const ledgerCommit = ledger.subjectCommit?.trim() ?? "";
  // CRITICAL STALENESS ISOLATION: ONLY variant === "verification" auto-downgrades on commit mismatch!
  // Historical "reviews" and "coverage" mirrors preserve their recorded historical state cleanly.
  const isVerificationLedger = ledger.variant === "verification";
  const ledgerStale =
    ledger.stale === true ||
    (isVerificationLedger && (!revCommit || Boolean(ledgerCommit && ledgerCommit !== revCommit)));
  const isStale = (row: LedgerRow): boolean => {
    if (ledgerStale) return true;
    if (row.stale === true || row.status === "stale-needs-rerun") return true;
    if (!isVerificationLedger) return false;
    const rowCommit = row.commit?.trim() ?? "";
    if (rowCommit && rowCommit !== revCommit) return true;
    return false;
  };

  const anyRowStale = ledger.rows.some((row) => isStale(row));
  const verificationSummaryStale =
    isVerificationLedger && (ledgerStale || anyRowStale);

  const activeFilters = new Map<string, string>();
  let searchQuery = "";
  let sortKey = "rowId";
  let sortDir: 1 | -1 = 1;
  const expandedRows = new Set<string>();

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

  const hasMultiValueFacet = facetDefs.some((def) => {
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
    return vals.length >= 2;
  });
  const isCompactLedger = ledger.rows.length <= 5 && !hasMultiValueFacet;
  if (isCompactLedger) {
    root.classList.add("is-compact");
  }

  const header = el("div", "wb-view-header");
  const hLeft = el("div", "wb-ledger-header-left");
  if (!options?.hideTitle) {
    hLeft.appendChild(el("h3", "wb-card-title", ledger.title));
  }
  const countBadge = el("span", "wb-badge wb-status-neutral wb-tabular");
  if (!isCompactLedger) {
    hLeft.appendChild(countBadge);
  }
  if (ledgerStale || verificationSummaryStale) {
    hLeft.appendChild(renderStatusBadge("stale-needs-rerun", "stale-needs-rerun"));
  }
  if (hLeft.children.length > 0) {
    header.appendChild(hLeft);
  }

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "wb-input wb-ledger-search";
  searchInput.placeholder = "Filter rows, paths, evidence…";
  searchInput.setAttribute("aria-label", `Filter ${ledger.title}`);
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderTable();
  });
  if (!isCompactLedger) {
    header.appendChild(searchInput);
  }
  if (header.children.length > 0) {
    root.appendChild(header);
  }

  // Optional summary cards (v1 backward compatibility + strict stale downgrade)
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

  // Facet chip bar (omitted cleanly on compact ledgers with <=5 rows and no multi-value facets)
  const facetBar = el("div", "wb-facet-bar");

  const syncSummaryFromLocal = (): void => {
    if (filterBus) {
      filterBus.notifyLedgerFilters(ledger.ledgerId, new Map(activeFilters));
    }
  };

  const renderFacets = (): void => {
    facetBar.innerHTML = "";
    if (isCompactLedger && activeFilters.size === 0) {
      facetBar.hidden = true;
      return;
    }
    facetBar.hidden = false;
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
      if (vals.length === 1 && !activeFilters.has(def.key) && !(def.values && def.values.length > 0)) {
        continue;
      }

      const isReviewsLedger = ledger.variant === "reviews";
      const group = el("div", "wb-facet-group");
      group.appendChild(el("span", "wb-facet-group-label", `${def.label}:`));
      for (const val of vals) {
        const active = activeFilters.get(def.key) === val;
        const count = ledger.rows.filter((r) => getRowFacetValue(r, def.key) === val).length;
        const filterCls = isReviewsLedger ? "wb-review-filter-btn" : "wb-chip";
        const chip = el("button", `${filterCls}${active ? " is-active" : ""}`);
        chip.type = "button";
        chip.setAttribute("aria-pressed", String(active));
        chip.textContent = `${val} (${count})`;
        chip.addEventListener("click", () => {
          if (active) activeFilters.delete(def.key);
          else activeFilters.set(def.key, val);
          syncSummaryFromLocal();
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
        syncSummaryFromLocal();
        renderFacets();
        renderTable();
      });
      facetBar.appendChild(reset);
    }
  };
  if (!isCompactLedger) {
    root.appendChild(facetBar);
  }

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
      case "commit":
        return String(row.commit ?? row.fields?.["subject"] ?? row.fields?.["commit"] ?? "");
      case "reviewer":
        return formatAgentAttribution(row.agent, row.reviewer);
      case "iterations":
        return row.fields?.["iterations"] ?? row.metric ?? "";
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
        const extraFields = row.fields ? Object.values(row.fields).map((v) => String(v)) : [];
        const loose = row as unknown as Record<string, unknown>;
        const hay = [
          row.rowId,
          row.title,
          row.category ?? "",
          row.severity ?? "",
          row.bucket ?? "",
          row.status,
          row.sourcePath ?? "",
          row.evidence ?? "",
          row.metric ?? "",
          row.commit ?? "",
          row.reviewer ?? "",
          formatAgentAttribution(row.agent, row.reviewer),
          row.agent?.type ?? "",
          row.agent?.runtime ?? "",
          row.agent?.model ?? "",
          row.agent?.effort ?? "",
          typeof loose["subject"] === "string" ? loose["subject"] : "",
          loose["iterations"] !== undefined ? String(loose["iterations"]) : "",
          typeof loose["disposition"] === "string" ? loose["disposition"] : "",
          typeof loose["outcome"] === "string" ? loose["outcome"] : "",
          ...extraFields,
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

    const cols =
      ledger.columns ??
      (ledger.variant === "reviews"
        ? [
            { key: "title", label: "Review", sortable: true },
            { key: "category", label: "Scope", sortable: true },
            { key: "status", label: "Verdict", sortable: true },
            { key: "commit", label: "Reviewed subject", sortable: true },
            { key: "iterations", label: "Iterations", sortable: true },
            { key: "reviewer", label: "Reviewer", sortable: true },
          ]
        : [
            { key: "rowId", label: "ID", sortable: true },
            {
              key: "title",
              label: ledger.variant === "verification" ? "Check" : "Item",
              sortable: true,
            },
            { key: "category", label: "Category", sortable: true },
            { key: "status", label: "Status", sortable: true },
            { key: "sourcePath", label: "Source", sortable: true },
          ]);

    const table = el("table", "wb-data-table");
    table.setAttribute("aria-label", ledger.title);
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
              td.appendChild(renderStatusBadge("stale-needs-rerun", "stale-needs-rerun"));
              if (rawStatus && rawStatus !== "stale-needs-rerun") {
                td.appendChild(
                  el(
                    "span",
                    ledger.variant === "reviews" ? "wb-row-meta" : "wb-chip",
                    `recorded: ${rawStatus}`
                  )
                );
              }
            } else {
              td.appendChild(renderStatusBadge(rawStatus, rawStatus));
            }
            if (strictWarning) {
              td.appendChild(renderStatusBadge("non-standard-status", "stop"));
            }
          } else if (col.key === "sourcePath") {
            const anchor = formatSourceAnchor(row.sourcePath, row.sourceLine);
            if (anchor) {
              td.appendChild(el("code", "wb-inline-code", anchor));
            } else {
              td.textContent = "—";
            }
            if (row.sourceMoved) {
              td.appendChild(renderStatusBadge("source-moved", "wait"));
            }
          } else if (col.key === "severity") {
            if (row.severity) {
              td.appendChild(renderSeverityMeter(row.severity, true));
            } else {
              td.textContent = "—";
            }
          } else if (col.key === "bucket") {
            if (row.bucket) {
              td.appendChild(renderStatusBadge(row.bucket, row.bucket));
            } else {
              td.textContent = "—";
            }
          } else if (col.key === "durationMs") {
            td.textContent = row.durationMs !== undefined ? `${row.durationMs}ms` : "—";
          } else if (col.key === "rowId") {
            td.className = "wb-mono-cell wb-tabular";
            td.textContent = row.rowId;
          } else if (col.key === "commit") {
            td.className = "wb-mono-cell wb-tabular";
            const subj = row.commit ?? row.fields?.["subject"] ?? row.fields?.["commit"];
            td.textContent = subj ? String(subj).slice(0, 12) : "—";
          } else if (col.key === "reviewer") {
            const reviewerLabel = formatAgentAttribution(row.agent, row.reviewer);
            const revRtIco = createRuntimeIcon(
              row.agent?.runtime ?? row.provenance?.runtime,
              14,
              row.agent?.model ?? row.provenance?.model ?? row.reviewer
            );
            if (revRtIco) {
              const cellInner = el("span", "wb-agent-cell");
              cellInner.appendChild(revRtIco);
              cellInner.appendChild(el("span", "", reviewerLabel || "—"));
              td.appendChild(cellInner);
            } else {
              td.textContent = reviewerLabel || "—";
            }
          } else if (col.key === "iterations") {
            const iterVal = row.fields?.["iterations"] ?? row.metric;
            td.textContent = iterVal !== undefined && iterVal !== "" ? String(iterVal) : "—";
          } else if (col.key === "title") {
            if (row.brandIcon) {
              td.appendChild(renderInlineBrandIcon(row.brandIcon, 16));
            }
            td.appendChild(el("strong", "wb-row-title", row.title));
            if (row.metric && ledger.variant !== "reviews") {
              if (stale && PASSING_CLAIM_RE.test(row.metric)) {
                const stripped = stripPassingClaims(row.metric);
                const staleMetric = el(
                  "span",
                  "wb-row-meta wb-tabular wb-status-stop",
                  stripped ? `stale (recorded: ${stripped})` : "stale — rerun required"
                );
                staleMetric.setAttribute("data-wb-stale", "true");
                td.appendChild(staleMetric);
              } else {
                td.appendChild(el("span", "wb-row-meta wb-tabular", row.metric));
              }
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
          const isReviewsEvidence = ledger.variant === "reviews";
          const effectiveCommit = row.commit?.trim() || ledgerCommit;
          if (effectiveCommit || stale) {
            meta.appendChild(
              el(
                "span",
                isReviewsEvidence
                  ? `wb-row-meta wb-tabular${stale ? " wb-status-stop" : ""}`
                  : `wb-chip ${stale ? "wb-status-stop" : ""}`,
                effectiveCommit
                  ? `commit: ${effectiveCommit.slice(0, 8)}${stale ? " (stale-needs-rerun)" : ""}`
                  : "commit: missing (stale-needs-rerun)"
              )
            );
          }
          const reviewerMeta = isReviewsEvidence
            ? formatAgentAttribution(row.agent, row.reviewer)
            : (row.reviewer ?? "");
          if (reviewerMeta) {
            meta.appendChild(
              el(
                "span",
                isReviewsEvidence ? "wb-row-meta" : "wb-chip",
                `reviewer: ${reviewerMeta}`
              )
            );
          }
          if (isReviewsEvidence && row.fields?.["iterations"] !== undefined) {
            meta.appendChild(
              el("span", "wb-row-meta wb-tabular", `iterations: ${row.fields["iterations"]}`)
            );
          }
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

  if (filterBus) {
    filterBus.registerLedger({
      ledgerId: ledger.ledgerId,
      variant: ledger.variant,
      sectionId,
      applyFilter(key: string, value: string) {
        if (activeFilters.get(key) === value) {
          activeFilters.delete(key);
        } else {
          activeFilters.set(key, value);
        }
        syncSummaryFromLocal();
        renderFacets();
        renderTable();
      },
      getFilters() {
        return new Map(activeFilters);
      },
    });
  }

  renderFacets();
  renderTable();
  return root;
}

/* ── Ontology Table, Review Verdicts, Prose Blocks ───────────────────────── */

export function renderOntologyTable(
  rows: OntologyRowSpec[],
  store: WorkbenchStore
): HTMLElement {
  const card = el("div", "wb-view wb-ontology-card");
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
    if (row.brandIcon) {
      nameTd.appendChild(renderInlineBrandIcon(row.brandIcon, 16));
    }
    nameTd.appendChild(el("strong", "", row.name));
    if (row.status) {
      nameTd.appendChild(renderStatusBadge(row.status, row.status));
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
    const verdictLabel = stale ? "stale-needs-rerun" : v.verdict;
    const card = el("article", `wb-card wb-verdict-card ${statusClass(verdictLabel)}`);
    card.setAttribute("data-wb-target", v.targetId);

    const head = el("div", "wb-card-header");
    const titleWrap = el("div", "wb-verdict-title-wrap");
    const verdictRtIco = createRuntimeIcon(
      v.agent?.runtime ?? v.provenance?.runtime,
      14,
      v.agent?.model ?? v.provenance?.model ?? v.reviewer
    );
    if (verdictRtIco) {
      titleWrap.appendChild(verdictRtIco);
    }
    if (v.brandIcon) {
      titleWrap.appendChild(renderInlineBrandIcon(v.brandIcon, 16));
    }
    titleWrap.appendChild(el("h3", "wb-card-title", `${v.reviewer} · ${v.scope}`));
    const verdictAgent = formatAgentAttribution(v.agent);
    if (verdictAgent) {
      titleWrap.appendChild(el("span", "wb-row-meta", verdictAgent));
    }
    head.appendChild(titleWrap);
    const badges = el("div", "wb-verdict-badges");
    badges.appendChild(renderStatusBadge(verdictLabel, verdictLabel));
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
    if (stale) {
      const recordedCommit = verdictCommit || sectionCommit;
      const fromTag = recordedCommit ? `@${recordedCommit.slice(0, 8)}` : "prior commit";
      const targetTag = revCommit ? `@${revCommit.slice(0, 8)}` : "active commit";
      const strippedSummary = v.summary
        .replace(
          /^\s*(?:PASS(?:ED)?|ACCEPT(?:ED)?|APPROV(?:ED|E)|CLEAN|GREEN)(?:\s*\([^)]*\))?\s*(?:[:—–-]\s*|$)/i,
          ""
        )
        .trim();
      const summaryEl = elRich(
        "p",
        "wb-verdict-summary",
        strippedSummary
          ? `Historical verdict from ${fromTag} (rerun required for ${targetTag}): ${strippedSummary}`
          : `Historical verdict from ${fromTag} (rerun required for ${targetTag}).`
      );
      summaryEl.setAttribute("data-wb-stale", "true");
      card.appendChild(summaryEl);
    } else {
      card.appendChild(elRich("p", "wb-verdict-summary", v.summary));
    }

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

export function renderCodebaseStructure(
  spec: CodebaseStructureSpec,
  store: WorkbenchStore,
  options?: { hideTitle?: boolean }
): HTMLElement {
  const root = el("div", "wb-view wb-codebase-structure");
  root.setAttribute("data-codebase-id", spec.id);
  if (spec.targetId) root.setAttribute("data-wb-target", spec.targetId);

  let activeFilter = "all";
  let filterMode: "layer" | "module" = "layer";
  let searchQuery = "";

  const strOrEmpty = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
  const strList = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];

  const uniqueLayers = Array.from(
    new Set(
      spec.modules
        .map((m) => strOrEmpty(m.layer))
        .filter((l): l is string => l.length > 0)
    )
  );
  if (uniqueLayers.length === 0) {
    filterMode = "module";
  }

  const moduleNameById = new Map<string, string>(spec.modules.map((m) => [m.id, m.name]));
  const specSummaryText = strOrEmpty(spec.summary) || strOrEmpty(spec.caption);

  if (!options?.hideTitle || specSummaryText) {
    const intro = el("div", "wb-view-header wb-cb-intro");
    if (!options?.hideTitle) {
      intro.appendChild(el("h3", "wb-card-title", spec.title));
    }
    if (specSummaryText) {
      intro.appendChild(elRich("p", "wb-row-meta wb-cb-summary", specSummaryText));
    }
    root.appendChild(intro);
  }

  // Interactive Toolbar: plain borderless filter buttons (.wb-cb-filter-btn, zero .wb-chip) + search
  const toolbar = el("div", "wb-cb-toolbar");
  const filterGroup = el("div", "wb-cb-filters");
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "wb-input wb-cb-search";
  searchInput.placeholder = "Filter modules, symbols, methods, anchors…";
  searchInput.setAttribute("aria-label", `Filter ${spec.title}`);

  const depStrip = el("div", "wb-cb-dep-strip");
  const grid = el("div", "wb-cb-grid");

  const renderFilters = (): void => {
    filterGroup.innerHTML = "";
    const optionsList: Array<{ key: string; label: string }> = [
      { key: "all", label: `All (${spec.modules.length})` },
      ...(filterMode === "layer"
        ? uniqueLayers.map((layer) => ({
            key: `layer:${layer}`,
            label: `${layer} (${spec.modules.filter((m) => strOrEmpty(m.layer) === layer).length})`,
          }))
        : spec.modules.map((m) => ({
            key: `mod:${m.id}`,
            label: m.name,
          }))),
    ];

    for (const opt of optionsList) {
      const isActive = activeFilter === opt.key;
      const btn = el("button", `wb-cb-filter-btn${isActive ? " is-active" : ""}`, opt.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(isActive));
      btn.setAttribute("data-cb-filter", opt.key);
      btn.addEventListener("click", () => {
        activeFilter = opt.key;
        renderFilters();
        renderDepStrip();
        renderGrid();
      });
      filterGroup.appendChild(btn);
    }

    if (activeFilter !== "all" || searchQuery.length > 0) {
      const clearBtn = el("button", "wb-cb-filter-btn wb-cb-filter-clear", "Reset");
      clearBtn.type = "button";
      clearBtn.addEventListener("click", () => {
        activeFilter = "all";
        searchQuery = "";
        searchInput.value = "";
        renderFilters();
        renderDepStrip();
        renderGrid();
      });
      filterGroup.appendChild(clearBtn);
    }
  };

  const renderDepStrip = (): void => {
    depStrip.innerHTML = "";
    const edges: Array<{ fromId: string; fromName: string; toId: string; toName: string }> = [];
    for (const mod of spec.modules) {
      for (const depId of strList(mod.dependsOn)) {
        edges.push({
          fromId: mod.id,
          fromName: mod.name,
          toId: depId,
          toName: moduleNameById.get(depId) ?? depId,
        });
      }
    }
    if (edges.length === 0) {
      depStrip.hidden = true;
      return;
    }
    depStrip.hidden = false;
    depStrip.appendChild(el("span", "wb-cb-dep-strip-label", "Module dependencies"));
    const itemsWrap = el("div", "wb-cb-dep-items");
    for (const edge of edges) {
      const isFocused = activeFilter === `mod:${edge.toId}` || activeFilter === `mod:${edge.fromId}`;
      const depBtn = el(
        "button",
        `wb-cb-dep-item${isFocused ? " is-active" : ""}`
      );
      depBtn.type = "button";
      depBtn.setAttribute("data-dep-from", edge.fromId);
      depBtn.setAttribute("data-dep-to", edge.toId);
      depBtn.appendChild(el("span", "", edge.fromName));
      depBtn.appendChild(el("span", "wb-cb-dep-arrow", "→"));
      depBtn.appendChild(el("span", "", edge.toName));
      depBtn.addEventListener("click", () => {
        const targetMod = spec.modules.find((m) => m.id === edge.toId);
        if (activeFilter === `mod:${edge.toId}`) {
          activeFilter = "all";
        } else {
          activeFilter = `mod:${edge.toId}`;
        }
        renderFilters();
        renderDepStrip();
        renderGrid();
        if (targetMod?.targetId) {
          store.selectTarget(targetMod.targetId);
        }
      });
      itemsWrap.appendChild(depBtn);
    }
    depStrip.appendChild(itemsWrap);
  };

  const renderGrid = (): void => {
    grid.innerHTML = "";
    const q = searchQuery;

    const visibleModules = spec.modules.filter((mod) => {
      if (activeFilter.startsWith("layer:")) {
        if (strOrEmpty(mod.layer) !== activeFilter.slice("layer:".length)) return false;
      } else if (activeFilter.startsWith("mod:")) {
        if (mod.id !== activeFilter.slice("mod:".length)) return false;
      }
      if (!q) return true;
      const modHay = `${mod.id} ${mod.name} ${mod.path} ${strOrEmpty(mod.layer)} ${strOrEmpty(mod.language)} ${strOrEmpty(mod.summary)}`.toLowerCase();
      if (modHay.includes(q)) return true;
      return (Array.isArray(mod.symbols) ? mod.symbols : []).some((sym) => {
        const methodsArr = Array.isArray(sym.methods) ? sym.methods : [];
        const symHay = [
          sym.id,
          sym.name,
          sym.kind,
          strOrEmpty(sym.extends),
          ...strList(sym.implements),
          ...strList(sym.dependsOn),
          strOrEmpty(sym.summary),
          strOrEmpty(sym.anchor),
          ...methodsArr.map((mt) => `${mt.name} ${mt.signature} ${strOrEmpty(mt.summary)} ${strOrEmpty(mt.anchor)}`),
        ]
          .join(" ")
          .toLowerCase();
        return symHay.includes(q);
      });
    });

    if (visibleModules.length === 0) {
      grid.appendChild(el("p", "wb-empty-note", "No modules or symbols match the current filter."));
      return;
    }

    for (const mod of visibleModules) {
      const modCard = el("article", "wb-cb-module");
      modCard.setAttribute("data-module-id", mod.id);
      if (mod.targetId) {
        modCard.setAttribute("data-target-id", mod.targetId);
        modCard.setAttribute("data-wb-target", mod.targetId);
      }

      const modHead = el("div", "wb-cb-module-head");
      const modTitleRow = el("div", "wb-cb-module-title-row");
      if (mod.brandIcon) {
        modTitleRow.appendChild(renderInlineBrandIcon(mod.brandIcon, 16));
      }
      if (mod.targetId) {
        const modNameBtn = el("button", "wb-cb-module-name wb-cb-link-btn", mod.name);
        modNameBtn.type = "button";
        modNameBtn.addEventListener("click", () => store.selectTarget(mod.targetId!));
        modTitleRow.appendChild(modNameBtn);
      } else {
        modTitleRow.appendChild(el("strong", "wb-cb-module-name", mod.name));
      }
      const modLayer = strOrEmpty(mod.layer);
      if (modLayer) {
        modTitleRow.appendChild(el("span", "wb-cb-layer-tag", modLayer));
      }
      modHead.appendChild(modTitleRow);
      modHead.appendChild(el("code", "wb-cb-module-path", mod.path));
      const modSummary = strOrEmpty(mod.summary);
      if (modSummary) {
        modHead.appendChild(elRich("p", "wb-cb-module-summary", modSummary));
      }
      const modDeps = strList(mod.dependsOn);
      if (modDeps.length > 0) {
        const depsRow = el("div", "wb-cb-module-deps");
        depsRow.appendChild(el("span", "wb-cb-deps-label", "depends on"));
        for (const depId of modDeps) {
          const depLabel = moduleNameById.get(depId) ?? depId;
          const depTag = el("button", "wb-cb-dep-tag", `→ ${depLabel}`);
          depTag.type = "button";
          depTag.addEventListener("click", () => {
            activeFilter = activeFilter === `mod:${depId}` ? "all" : `mod:${depId}`;
            renderFilters();
            renderDepStrip();
            renderGrid();
          });
          depsRow.appendChild(depTag);
        }
        modHead.appendChild(depsRow);
      }
      modCard.appendChild(modHead);

      const modHayMatches =
        !q ||
        `${mod.id} ${mod.name} ${mod.path} ${modLayer} ${strOrEmpty(mod.language)} ${modSummary}`
          .toLowerCase()
          .includes(q);

      const symsWrap = el("div", "wb-cb-symbols");
      for (const sym of Array.isArray(mod.symbols) ? mod.symbols : []) {
        const symMethods = Array.isArray(sym.methods) ? sym.methods : [];
        if (!modHayMatches && q) {
          const symHay = [
            sym.id,
            sym.name,
            sym.kind,
            strOrEmpty(sym.extends),
            ...strList(sym.implements),
            ...strList(sym.dependsOn),
            strOrEmpty(sym.summary),
            strOrEmpty(sym.anchor),
            ...symMethods.map((mt) => `${mt.name} ${mt.signature} ${strOrEmpty(mt.summary)} ${strOrEmpty(mt.anchor)}`),
          ]
            .join(" ")
            .toLowerCase();
          if (!symHay.includes(q)) continue;
        }

        const symBox = el("div", "wb-cb-symbol");
        symBox.setAttribute("data-symbol-id", sym.id);
        const symTargetId = sym.targetId ?? mod.targetId;
        if (sym.targetId) {
          symBox.setAttribute("data-target-id", sym.targetId);
          symBox.setAttribute("data-wb-target", sym.targetId);
          symBox.tabIndex = 0;
          symBox.setAttribute("role", "button");
          symBox.addEventListener("click", () => store.selectTarget(sym.targetId!));
          symBox.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              store.selectTarget(sym.targetId!);
            }
          });
        }

        const symHead = el("div", "wb-cb-symbol-head");
        const symTitle = el("div", "wb-cb-symbol-title");
        symTitle.appendChild(el("span", "wb-cb-kind wb-cb-symbol-kind", sym.kind));
        symTitle.appendChild(el("strong", "wb-cb-symbol-name", sym.name));
        const symExtends = strOrEmpty(sym.extends);
        if (symExtends) {
          symTitle.appendChild(el("span", "wb-cb-extends wb-cb-symbol-extends", `extends ${symExtends}`));
        }
        symHead.appendChild(symTitle);
        symHead.appendChild(el("code", "wb-cb-method-anchor wb-cb-anchor", strOrEmpty(sym.anchor)));
        symBox.appendChild(symHead);

        const symSummary = strOrEmpty(sym.summary);
        if (symSummary) {
          symBox.appendChild(elRich("p", "wb-cb-symbol-summary", symSummary));
        }

        if (symMethods.length > 0) {
          const mList = el("ul", "wb-cb-methods");
          for (const method of symMethods) {
            const mTarget = method.targetId ?? symTargetId;
            const li = el("li", `wb-cb-method${mTarget ? " is-clickable" : ""}`);
            if (method.targetId) {
              li.setAttribute("data-target-id", method.targetId);
              li.setAttribute("data-wb-target", method.targetId);
            }
            const visChar = method.visibility === "protected" ? "#" : "+";
            li.appendChild(el("span", "wb-cb-method-vis wb-cb-vis", visChar));
            li.appendChild(el("span", "wb-cb-method-name", method.name));
            li.appendChild(el("code", "wb-cb-method-sig", method.signature));
            const mAnchor = strOrEmpty(method.anchor);
            if (mAnchor) {
              li.appendChild(el("code", "wb-cb-method-anchor", mAnchor));
            }
            if (mTarget) {
              li.tabIndex = 0;
              li.setAttribute("role", "button");
              li.addEventListener("click", (ev) => {
                ev.stopPropagation();
                store.selectTarget(mTarget);
              });
              li.addEventListener("keydown", (ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  ev.stopPropagation();
                  store.selectTarget(mTarget);
                }
              });
            }
            mList.appendChild(li);
          }
          symBox.appendChild(mList);
        }

        symsWrap.appendChild(symBox);
      }

      modCard.appendChild(symsWrap);
      grid.appendChild(modCard);
    }
  };

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderFilters();
    renderGrid();
  });

  toolbar.append(filterGroup, searchInput);
  root.append(toolbar, depStrip, grid);
  renderFilters();
  renderDepStrip();
  renderGrid();
  return root;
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

  const targetAgent = formatAgentAttribution(target.agent);
  if (targetAgent) {
    const agRow = el("div", "wb-inspector-source");
    agRow.appendChild(el("span", "wb-inspector-label", "Agent"));
    agRow.appendChild(el("span", "wb-row-meta", targetAgent));
    body.appendChild(agRow);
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

  // Task Receipt & Specification (populated when target belongs to a Plan task-graph)
  let matchedTask: TaskNodeSpec | null = null;
  for (const p of revision.pages) {
    for (const sec of p.sections) {
      if (sec.kind === "task-graph") {
        const found = sec.graph.tasks.find((t) => t.targetId === target.targetId);
        if (found) {
          matchedTask = found;
          break;
        }
      }
    }
    if (matchedTask) break;
  }

  if (matchedTask) {
    const taskSec = el("div", "wb-inspector-section wb-inspector-task");
    taskSec.appendChild(el("h3", "wb-subheading", `Task Receipt · ${matchedTask.taskId}`));
    if (matchedTask.summary) {
      taskSec.appendChild(elRich("p", "wb-task-spec-summary", matchedTask.summary));
    }
    const tMeta = el("div", "wb-task-spec-meta");
    tMeta.appendChild(renderStatusBadge(matchedTask.status, matchedTask.status));
    const taskAgentLabel = formatAgentAttribution(matchedTask.agent, matchedTask.owner);
    if (taskAgentLabel) tMeta.appendChild(el("span", "wb-row-meta", taskAgentLabel));
    if (matchedTask.domain) tMeta.appendChild(el("span", "wb-row-meta", matchedTask.domain));
    if (matchedTask.receiptCommit || matchedTask.provenance) {
      tMeta.appendChild(
        renderProvenanceStamp(
          matchedTask.provenance ?? {
            label: "receipt",
            commit: matchedTask.receiptCommit,
            date: matchedTask.receiptAt,
            verified: false,
          }
        )
      );
    }
    taskSec.appendChild(tMeta);
    if (matchedTask.specDetails && matchedTask.specDetails.length > 0) {
      const ul = el("ul", "wb-tradeoff-list");
      for (const detail of matchedTask.specDetails) ul.appendChild(elRich("li", "", detail));
      taskSec.appendChild(ul);
    }
    if (matchedTask.artifacts && matchedTask.artifacts.length > 0) {
      const artWrap = el("div", "wb-task-artifacts");
      artWrap.appendChild(el("strong", "", "Artifacts: "));
      for (const a of matchedTask.artifacts) {
        artWrap.appendChild(el("code", "wb-inline-code", a));
      }
      taskSec.appendChild(artWrap);
    }
    if (matchedTask.specCode) {
      taskSec.appendChild(
        renderCodePane(matchedTask.specCode, matchedTask.specLanguage ?? "typescript", {
          sourcePath: matchedTask.sourcePath,
          sourceLine: matchedTask.sourceLine,
        })
      );
    }
    body.appendChild(taskSec);
  }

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
      el("h3", "wb-subheading", `Feedback history (${relatedDispositions.length})`)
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

export { formatAgentAttribution, statusToTone };
