/**
 * Reactive Workbench Store, Deep Hash Router, Persistence, and Search Index.
 */

import type {
  AgentAttribution,
  FeedbackDisposition,
  FeedbackDraft,
  FeedbackIntent,
  FeedbackPrefill,
  PageData,
  ResolvedTheme,
  RevisionData,
  SearchEntry,
  SnapshotData,
  StatusTone,
  TargetRecord,
  ThemePreference,
  WorkbenchState,
} from "./types";

export type StateListener = (state: WorkbenchState, changed: Set<string>) => void;

const THEME_STORAGE_KEY = "gobbi-wb:theme";
const RAIL_STORAGE_KEY = "gobbi-wb:rail-collapsed";

const memoryStorage = new Map<string, string>();

function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStorage.get(key) ?? null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryStorage.set(key, value);
  }
}

export function draftsStorageKey(sessionId: string, topicId: string, revId: string): string {
  return `gobbi-wb:${sessionId}:${topicId}:${revId}`;
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === "light" || pref === "dark") {
    return pref;
  }
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function loadDrafts(sessionId: string, topicId: string, revId: string): FeedbackDraft[] {
  const raw = storageGet(draftsStorageKey(sessionId, topicId, revId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FeedbackDraft =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as FeedbackDraft).commentId === "string" &&
        typeof (item as FeedbackDraft).targetId === "string" &&
        typeof (item as FeedbackDraft).requestText === "string" &&
        (item as FeedbackDraft).sessionId === sessionId &&
        (item as FeedbackDraft).topicId === topicId &&
        (item as FeedbackDraft).rev === revId
    );
  } catch {
    return [];
  }
}

export function saveDrafts(
  sessionId: string,
  topicId: string,
  revId: string,
  drafts: FeedbackDraft[]
): void {
  const scoped = drafts.filter(
    (d) => d.sessionId === sessionId && d.topicId === topicId && d.rev === revId
  );
  storageSet(draftsStorageKey(sessionId, topicId, revId), JSON.stringify(scoped));
}

export interface ParsedHash {
  rev?: string;
  page?: string;
  target?: string;
}

export function parseHash(hash: string): ParsedHash {
  const clean = hash.replace(/^#/, "").trim();
  if (!clean) return {};
  const params = new URLSearchParams(clean);
  const rev = params.get("rev") ?? undefined;
  const page = params.get("page") ?? undefined;
  const target = params.get("target") ?? undefined;
  return {
    rev: rev || undefined,
    page: page || undefined,
    target: target || undefined,
  };
}

export function formatHash(revId: string, pageId: string, targetId: string | null): string {
  const parts: string[] = [
    `rev=${encodeURIComponent(revId)}`,
    `page=${encodeURIComponent(pageId)}`,
  ];
  if (targetId) {
    parts.push(`target=${encodeURIComponent(targetId)}`);
  }
  return `#${parts.join("&")}`;
}

export function statusToTone(status?: string): StatusTone {
  if (!status) return "neutral";
  const s = status.toLowerCase();
  if (
    s === "ok" ||
    s === "passed" ||
    s === "ready" ||
    s === "done" ||
    s === "complete" ||
    s === "accepted" ||
    s === "accept" ||
    s === "locked" ||
    s === "resolved" ||
    s === "fixed"
  ) {
    return "ok";
  }
  if (
    s === "wait" ||
    s === "open" ||
    s === "pending" ||
    s === "in-progress" ||
    s === "revise" ||
    s === "warning" ||
    s === "partial" ||
    s === "received" ||
    s === "copied" ||
    s === "re-anchor-needed"
  ) {
    return "wait";
  }
  if (
    s === "stop" ||
    s === "fail" ||
    s === "failed" ||
    s === "blocked" ||
    s === "blocker" ||
    s === "overturned" ||
    s === "reject" ||
    s === "rejected" ||
    s === "high" ||
    s === "stale-needs-rerun"
  ) {
    return "stop";
  }
  if (
    s === "queued" ||
    s === "planned" ||
    s === "not run" ||
    s === "not-run" ||
    s === "inconclusive" ||
    s === "deferred" ||
    s === "neutral" ||
    s === "skipped"
  ) {
    return "neutral";
  }
  return "neutral";
}

export function statusClass(status?: string): string {
  return `wb-status-${statusToTone(status)}`;
}

export type RuntimeIconId =
  | "wb-rt-claude"
  | "wb-rt-antigravity"
  | "wb-rt-codex"
  | "wb-rt-grok";

const RUNTIME_SVG_NS = "http://www.w3.org/2000/svg";

function matchRuntimeIconToken(raw?: string): RuntimeIconId | null {
  if (!raw || typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s.includes("claude") || s.includes("anthropic")) return "wb-rt-claude";
  if (s.includes("antigravity") || s.includes("gemini")) return "wb-rt-antigravity";
  if (s.includes("codex") || s.includes("openai") || s.includes("gpt") || /\bo[134](?:-|\b)/.test(s)) {
    return "wb-rt-codex";
  }
  if (s.includes("grok") || s.includes("xai") || s.includes("x.ai")) return "wb-rt-grok";
  return null;
}

export function runtimeIconId(value?: string, fallback?: string): RuntimeIconId | null {
  return matchRuntimeIconToken(value) ?? matchRuntimeIconToken(fallback);
}

export function createRuntimeIcon(
  value?: string,
  size = 14,
  fallback?: string
): SVGSVGElement | null {
  const id = runtimeIconId(value, fallback);
  if (!id || typeof document === "undefined") return null;
  const svg = document.createElementNS(RUNTIME_SVG_NS, "svg");
  svg.setAttribute("class", "wb-runtime-ico");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const use = document.createElementNS(RUNTIME_SVG_NS, "use");
  use.setAttribute("href", `#${id}`);
  svg.appendChild(use);
  return svg;
}

export function formatAgentAttribution(
  agent?: AgentAttribution,
  fallbackOwner?: string
): string {
  if (!agent) {
    return fallbackOwner?.trim() ?? "";
  }
  const typeLabel = agent.type?.trim() ?? "";
  const rawModel = agent.model?.trim() ?? "";
  const rawEffort = agent.effort?.trim() ?? "";
  const modelAttested = Boolean(rawModel && rawModel.toLowerCase() !== "unverified");
  const effortAttested = Boolean(rawEffort && rawEffort.toLowerCase() !== "unverified");
  if (modelAttested && effortAttested) {
    return `${typeLabel} · ${rawModel} · ${rawEffort}`;
  }
  if (modelAttested) {
    return `${typeLabel} · ${rawModel}`;
  }
  return typeLabel ? `${typeLabel} · unverified` : (fallbackOwner?.trim() ?? "unverified");
}

export function buildSearchIndex(revision: RevisionData): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const seen = new Set<string>();

  for (const page of revision.pages) {
    entries.push({
      id: `page:${page.pageId}`,
      kind: "page",
      title: page.title,
      subtitle: page.pageCode
        ? `${page.pageCode} · ${page.productArea ?? page.kind}`
        : page.productArea
          ? `${page.kind} · ${page.productArea}`
          : page.kind,
      pageId: page.pageId,
      keywords: `${page.title} ${page.pageCode ?? ""} ${page.navLabel ?? ""} ${page.productArea ?? ""} ${page.kind}`.toLowerCase(),
    });

    for (const section of page.sections) {
      if (section.kind === "decision-gate") {
        const g = section.gate;
        const key = `decision:${g.targetId}`;
        if (!seen.has(key)) {
          seen.add(key);
          entries.push({
            id: key,
            kind: "decision",
            title: g.title,
            subtitle: `Decision · ${g.disposition}`,
            pageId: page.pageId,
            targetId: g.targetId,
            sectionId: section.id,
            status: g.disposition,
            keywords: `${g.title} ${g.question ?? g.prompt} ${g.rationale ?? ""} ${g.targetId} ${g.options.map((o) => o.label).join(" ")}`.toLowerCase(),
          });
        }
      } else if (section.kind === "task-graph") {
        for (const task of section.graph.tasks) {
          const key = `task:${task.targetId}`;
          if (!seen.has(key)) {
            seen.add(key);
            const agentText = formatAgentAttribution(task.agent, task.owner);
            entries.push({
              id: key,
              kind: "task",
              title: `${task.taskId} · ${task.title}`,
              subtitle: `Task · ${task.status}${agentText ? ` · ${agentText}` : ""}`,
              pageId: page.pageId,
              targetId: task.targetId,
              sectionId: section.id,
              status: task.status,
              keywords: `${task.taskId} ${task.title} ${task.targetId} ${task.summary ?? ""} ${agentText} ${task.owner ?? ""}`.toLowerCase(),
            });
          }
        }
      } else if (section.kind === "ledger") {
        const variant = section.ledger.variant;
        const kind: SearchEntry["kind"] =
          variant === "issues"
            ? "issue"
            : variant === "risks"
              ? "risk"
              : variant === "outputs"
                ? "output"
                : variant === "decisions"
                  ? "decision"
                  : "check";
        for (const row of section.ledger.rows) {
          const key = `${kind}:${row.targetId}:${row.rowId}`;
          if (!seen.has(key)) {
            seen.add(key);
            entries.push({
              id: key,
              kind,
              title: row.title,
              subtitle: `${section.ledger.title} · ${row.category ?? row.bucket ?? row.status}`,
              pageId: page.pageId,
              targetId: row.targetId,
              sectionId: section.id,
              status: row.status,
              keywords: `${row.rowId} ${row.title} ${row.targetId} ${row.category ?? ""} ${row.sourcePath ?? ""} ${row.evidence ?? ""}`.toLowerCase(),
            });
          }
        }
      } else if (section.kind === "codebase-structure" && section.codebaseStructure) {
        for (const mod of section.codebaseStructure.modules) {
          for (const sym of mod.symbols) {
            const key = `codebase:${mod.id}:${sym.id}`;
            if (!seen.has(key)) {
              seen.add(key);
              const methodsText = sym.methods.map((m) => `${m.name} ${m.signature}`).join(" ");
              entries.push({
                id: key,
                kind: "target",
                title: `${sym.kind} ${sym.name}`,
                subtitle: `${mod.name} · ${sym.anchor}`,
                pageId: page.pageId,
                targetId: sym.targetId ?? mod.targetId ?? section.codebaseStructure.targetId,
                sectionId: section.id,
                keywords: `${mod.name} ${mod.path} ${mod.layer ?? ""} ${sym.name} ${sym.kind} ${sym.extends ?? ""} ${sym.summary} ${sym.anchor} ${methodsText}`.toLowerCase(),
              });
            }
          }
        }
      }
    }
  }

  for (const target of Object.values(revision.targets)) {
    const key = `target:${target.targetId}`;
    if (!seen.has(key)) {
      seen.add(key);
      entries.push({
        id: key,
        kind: "target",
        title: target.label,
        subtitle: `${target.kind} · ${target.targetId}${target.sourcePath ? ` · ${target.sourcePath}` : ""}`,
        pageId: target.pageId,
        targetId: target.targetId,
        status: target.status,
        keywords: [
          target.targetId,
          target.label,
          target.kind,
          target.artifactId,
          target.sourcePath ?? "",
          target.quote ?? "",
          target.ontology?.definition ?? "",
        ]
          .join(" ")
          .toLowerCase(),
      });
    }
  }

  return entries;
}

export class WorkbenchStore {
  public readonly snapshot: SnapshotData;
  private state: WorkbenchState;
  private listeners = new Set<StateListener>();
  private searchCache = new Map<string, SearchEntry[]>();
  private mediaQuery: MediaQueryList | null = null;
  private handleHashBound: () => void;
  private handleThemeMediaBound: () => void;

  constructor(snapshot: SnapshotData) {
    this.snapshot = snapshot;
    const savedTheme = storageGet(THEME_STORAGE_KEY);
    const themePreference: ThemePreference =
      savedTheme === "light" || savedTheme === "dark" || savedTheme === "system"
        ? savedTheme
        : "system";
    const railCollapsed = storageGet(RAIL_STORAGE_KEY) === "true";

    const parsed = parseHash(typeof window !== "undefined" ? window.location.hash : "");
    const initialRev = this.findRevision(parsed.rev ?? snapshot.activeRev) ?? snapshot.revisions[0];
    if (!initialRev) {
      throw new Error("Snapshot contains zero revisions.");
    }

    const firstPage =
      initialRev.pages.find((p) => p.kind === "overview")?.pageId ??
      initialRev.pages[0]?.pageId ??
      "overview";
    let activePageId = firstPage;
    let selectedTargetId: string | null = null;
    let missingTargetId: string | null = null;
    let inspectorOpen = false;

    if (parsed.page && initialRev.pages.some((p) => p.pageId === parsed.page)) {
      activePageId = parsed.page;
    }

    if (parsed.target) {
      const target = initialRev.targets[parsed.target];
      if (target) {
        selectedTargetId = target.targetId;
        inspectorOpen = true;
        if (initialRev.pages.some((p) => p.pageId === target.pageId)) {
          activePageId = target.pageId;
        }
      } else {
        missingTargetId = parsed.target;
      }
    }

    this.state = {
      activeRevId: initialRev.revId,
      activePageId,
      selectedTargetId,
      missingTargetId,
      inspectorOpen,
      feedbackOpen: false,
      feedbackTab: "drafts",
      feedbackPrefill: null,
      feedbackExportNotice: null,
      searchOpen: false,
      railCollapsed,
      mobileRailOpen: false,
      themePreference,
      resolvedTheme: resolveTheme(themePreference),
      activeSectionId: null,
      drafts: loadDrafts(snapshot.sessionId, snapshot.topicId, initialRev.revId),
    };

    this.handleHashBound = () => this.applyLocationHash();
    this.handleThemeMediaBound = () => {
      if (this.state.themePreference === "system") {
        this.patch({ resolvedTheme: resolveTheme("system") }, ["theme"]);
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("hashchange", this.handleHashBound);
      if (typeof window.matchMedia === "function") {
        this.mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        this.mediaQuery.addEventListener("change", this.handleThemeMediaBound);
      }
    }

    this.syncRootAttributes();
    this.syncHash(true);
  }

  public destroy(): void {
    if (typeof window !== "undefined") {
      window.removeEventListener("hashchange", this.handleHashBound);
    }
    if (this.mediaQuery) {
      this.mediaQuery.removeEventListener("change", this.handleThemeMediaBound);
    }
    this.listeners.clear();
  }

  public getState(): Readonly<WorkbenchState> {
    return this.state;
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public findRevision(revId: string): RevisionData | undefined {
    return this.snapshot.revisions.find((r) => r.revId === revId);
  }

  public getRevisionById(revId: string): RevisionData | undefined {
    return this.findRevision(revId);
  }

  public getActiveRevision(): RevisionData {
    const rev = this.findRevision(this.state.activeRevId) ?? this.snapshot.revisions[0];
    if (!rev) {
      throw new Error("Active revision missing.");
    }
    return rev;
  }

  public getActivePage(): PageData {
    const rev = this.getActiveRevision();
    const page = rev.pages.find((p) => p.pageId === this.state.activePageId) ?? rev.pages[0];
    if (!page) {
      throw new Error(`Revision ${rev.revId} contains no pages.`);
    }
    return page;
  }

  public getTarget(targetId: string | null): TargetRecord | null {
    if (!targetId) return null;
    return this.getActiveRevision().targets[targetId] ?? null;
  }

  public getDispositionsForRevision(revId?: string): FeedbackDisposition[] {
    const rev = revId ? this.findRevision(revId) : this.getActiveRevision();
    return rev?.feedbackDispositions ?? [];
  }

  public getSearchIndex(): SearchEntry[] {
    const rev = this.getActiveRevision();
    let cached = this.searchCache.get(rev.revId);
    if (!cached) {
      cached = buildSearchIndex(rev);
      this.searchCache.set(rev.revId, cached);
    }
    return cached;
  }

  public switchRevision(revId: string): void {
    const nextRev = this.findRevision(revId);
    if (!nextRev || nextRev.revId === this.state.activeRevId) return;

    const currentTargetId = this.state.selectedTargetId;
    let activePageId = nextRev.pages.some((p) => p.pageId === this.state.activePageId)
      ? this.state.activePageId
      : (nextRev.pages[0]?.pageId ?? "overview");
    let selectedTargetId: string | null = null;
    let missingTargetId: string | null = null;
    let inspectorOpen = this.state.inspectorOpen;

    if (currentTargetId) {
      const preserved = nextRev.targets[currentTargetId];
      if (preserved) {
        selectedTargetId = preserved.targetId;
        if (nextRev.pages.some((p) => p.pageId === preserved.pageId)) {
          activePageId = preserved.pageId;
        }
      } else {
        missingTargetId = currentTargetId;
        inspectorOpen = false;
      }
    }

    const drafts = loadDrafts(this.snapshot.sessionId, this.snapshot.topicId, nextRev.revId);
    const nextPrefill = this.state.feedbackOpen ? this.state.feedbackPrefill : null;
    this.patch(
      {
        activeRevId: nextRev.revId,
        activePageId,
        selectedTargetId,
        missingTargetId,
        inspectorOpen,
        activeSectionId: null,
        feedbackPrefill: nextPrefill,
        feedbackExportNotice: null,
        drafts,
      },
      ["rev", "page", "target", "inspector", "drafts"]
    );
    this.syncHash(false);
  }

  public navigatePage(pageId: string, sectionId?: string | null): void {
    const rev = this.getActiveRevision();
    if (!rev.pages.some((p) => p.pageId === pageId)) return;

    const currentTarget = this.state.selectedTargetId
      ? rev.targets[this.state.selectedTargetId] ?? null
      : null;
    const clearStaleTarget =
      Boolean(this.state.selectedTargetId) &&
      (!currentTarget || currentTarget.pageId !== pageId);
    const clearMissingTarget =
      Boolean(this.state.missingTargetId) && pageId !== this.state.activePageId;

    const partial: Partial<WorkbenchState> = {
      activePageId: pageId,
      mobileRailOpen: false,
      activeSectionId: sectionId ?? null,
    };
    const changedKeys = ["page", "rail"];
    if (sectionId) {
      changedKeys.push("scrollspy");
    }

    if (clearStaleTarget) {
      partial.selectedTargetId = null;
      changedKeys.push("target");
      if (this.state.inspectorOpen) {
        partial.inspectorOpen = false;
        changedKeys.push("inspector");
      }
    }

    if (clearMissingTarget) {
      partial.missingTargetId = null;
      if (!changedKeys.includes("target")) {
        changedKeys.push("target");
      }
    }

    this.patch(partial, changedKeys);
    this.syncHash(false);
  }

  public selectTarget(targetId: string, openInspector = true): void {
    const rev = this.getActiveRevision();
    const target = rev.targets[targetId];
    if (!target) {
      this.patch(
        {
          selectedTargetId: null,
          missingTargetId: targetId,
          inspectorOpen: false,
        },
        ["target", "inspector"]
      );
      this.syncHash(false);
      return;
    }

    const pageChanged = target.pageId !== this.state.activePageId &&
      rev.pages.some((p) => p.pageId === target.pageId);

    this.patch(
      {
        activePageId: pageChanged ? target.pageId : this.state.activePageId,
        selectedTargetId: target.targetId,
        missingTargetId: null,
        inspectorOpen: openInspector,
        mobileRailOpen: false,
      },
      pageChanged ? ["page", "target", "inspector", "rail"] : ["target", "inspector"]
    );
    this.syncHash(false);
  }

  public clearMissingTarget(): void {
    if (!this.state.missingTargetId) return;
    this.patch({ missingTargetId: null }, ["target"]);
    this.syncHash(true);
  }

  public setInspectorOpen(open: boolean): void {
    if (this.state.inspectorOpen === open) return;
    this.patch({ inspectorOpen: open }, ["inspector"]);
  }

  private buildDefaultPrefill(): FeedbackPrefill {
    const rev = this.getActiveRevision();
    const target = this.getTarget(this.state.selectedTargetId);
    const activePage = this.getActivePage();
    const pageTarget = rev.targets[activePage.pageId];
    if (target) {
      return {
        composerRev: rev.revId,
        targetId: target.targetId,
        artifactId: target.artifactId,
        targetLabel: target.label,
        pageId: target.pageId,
        sourcePath: target.sourcePath,
        sourceLine: target.sourceLine,
        quote: target.quote,
        intent: "change",
      };
    }
    return {
      composerRev: rev.revId,
      targetId: pageTarget?.targetId ?? activePage.pageId,
      artifactId: pageTarget?.artifactId ?? activePage.pageId,
      targetLabel: pageTarget?.label ?? activePage.title,
      pageId: activePage.pageId,
      sourcePath: pageTarget?.sourcePath,
      sourceLine: pageTarget?.sourceLine,
      quote: pageTarget?.quote,
      intent: "change",
    };
  }

  public openFeedback(prefill?: FeedbackPrefill, tab?: "drafts" | "dispositions"): void {
    const resolvedPrefill = prefill
      ? { ...prefill, composerRev: prefill.composerRev || this.state.activeRevId }
      : (this.state.feedbackPrefill ?? this.buildDefaultPrefill());
    this.patch(
      {
        feedbackOpen: true,
        feedbackTab: tab ?? (prefill ? "drafts" : this.state.feedbackTab),
        feedbackPrefill: resolvedPrefill,
        feedbackExportNotice: null,
      },
      ["feedback"]
    );
  }

  public openFeedbackForTarget(
    targetId: string,
    intent: FeedbackIntent = "change",
    quote?: string,
    requestText?: string
  ): void {
    const revId = this.state.activeRevId;
    const target = this.getTarget(targetId);
    const activePage = this.getActivePage();
    const prefill: FeedbackPrefill = target
      ? {
          composerRev: revId,
          targetId: target.targetId,
          artifactId: target.artifactId,
          targetLabel: target.label,
          pageId: target.pageId,
          sourcePath: target.sourcePath,
          sourceLine: target.sourceLine,
          quote: quote ?? target.quote,
          intent,
          requestText,
        }
      : {
          composerRev: revId,
          targetId,
          artifactId: activePage.pageId,
          targetLabel: targetId,
          pageId: activePage.pageId,
          quote,
          intent,
          requestText,
        };
    this.openFeedback(prefill, "drafts");
  }

  public updateFeedbackPrefillDraft(
    updates: Partial<Pick<FeedbackPrefill, "intent" | "quote" | "requestText">>
  ): void {
    const base = this.state.feedbackPrefill ?? this.buildDefaultPrefill();
    this.state = {
      ...this.state,
      feedbackPrefill: {
        ...base,
        ...updates,
      },
    };
  }

  public reanchorFeedbackComposerToActiveRev(): void {
    const activeRev = this.getActiveRevision();
    const activePage = this.getActivePage();
    const prev = this.state.feedbackPrefill;
    const nextTarget = prev ? activeRev.targets[prev.targetId] : undefined;
    const pageTarget = activeRev.targets[activePage.pageId];

    const reanchored: FeedbackPrefill = nextTarget
      ? {
          composerRev: activeRev.revId,
          targetId: nextTarget.targetId,
          artifactId: nextTarget.artifactId,
          targetLabel: nextTarget.label,
          pageId: nextTarget.pageId,
          sourcePath: nextTarget.sourcePath,
          sourceLine: nextTarget.sourceLine,
          quote: nextTarget.quote,
          intent: prev?.intent ?? "change",
          requestText: prev?.requestText,
        }
      : {
          composerRev: activeRev.revId,
          targetId: pageTarget?.targetId ?? activePage.pageId,
          artifactId: pageTarget?.artifactId ?? activePage.pageId,
          targetLabel: pageTarget?.label ?? activePage.title,
          pageId: activePage.pageId,
          sourcePath: pageTarget?.sourcePath,
          sourceLine: pageTarget?.sourceLine,
          quote: pageTarget?.quote ?? activePage.title,
          intent: prev?.intent ?? "change",
          requestText: prev?.requestText,
        };

    this.patch(
      {
        feedbackPrefill: reanchored,
        feedbackExportNotice: null,
      },
      ["feedback"]
    );
  }

  public setFeedbackOpen(open: boolean): void {
    if (this.state.feedbackOpen === open) return;
    if (open) {
      const prefill = this.state.feedbackPrefill ?? this.buildDefaultPrefill();
      this.patch(
        {
          feedbackOpen: true,
          feedbackPrefill: prefill,
          feedbackExportNotice: null,
        },
        ["feedback"]
      );
    } else {
      this.patch(
        {
          feedbackOpen: false,
          feedbackPrefill: null,
          feedbackExportNotice: null,
        },
        ["feedback"]
      );
    }
  }

  public setFeedbackTab(tab: "drafts" | "dispositions"): void {
    if (this.state.feedbackTab === tab) return;
    this.patch({ feedbackTab: tab }, ["feedback"]);
  }

  public clearFeedbackPrefill(): void {
    this.patch({ feedbackPrefill: null }, ["feedback"]);
  }

  public addDraft(input: {
    rev?: string;
    targetId: string;
    artifactId: string;
    targetLabel: string;
    pageId: string;
    sourcePath?: string;
    sourceLine?: number;
    quote?: string;
    intent: FeedbackIntent;
    requestText: string;
  }): FeedbackDraft {
    const revId = input.rev ?? this.state.feedbackPrefill?.composerRev ?? this.state.activeRevId;
    const isActiveRev = revId === this.state.activeRevId;
    const baseDrafts = isActiveRev
      ? this.state.drafts
      : loadDrafts(this.snapshot.sessionId, this.snapshot.topicId, revId);
    const seq = baseDrafts.length + 1;
    const stamp = Date.now().toString(36).slice(-4);
    const draft: FeedbackDraft = {
      commentId: `cmt-${revId}-${String(seq).padStart(2, "0")}-${stamp}`,
      sessionId: this.snapshot.sessionId,
      topicId: this.snapshot.topicId,
      rev: revId,
      artifactId: input.artifactId,
      targetId: input.targetId,
      targetLabel: input.targetLabel,
      pageId: input.pageId,
      sourcePath: input.sourcePath,
      sourceLine: input.sourceLine,
      quote: input.quote?.trim() || undefined,
      intent: input.intent,
      requestText: input.requestText.trim(),
      createdAt: new Date().toISOString(),
      state: "draft",
    };
    const nextRevDrafts = [...baseDrafts, draft];
    saveDrafts(this.snapshot.sessionId, this.snapshot.topicId, revId, nextRevDrafts);
    if (isActiveRev) {
      this.patch(
        {
          drafts: nextRevDrafts,
          feedbackPrefill: this.buildDefaultPrefill(),
          feedbackExportNotice: null,
        },
        ["drafts", "feedback"]
      );
    } else {
      this.patch(
        {
          feedbackPrefill: this.buildDefaultPrefill(),
          feedbackExportNotice: `Saved draft ${draft.commentId} under origin revision ${revId}. Switch to ${revId} to view or export it.`,
        },
        ["feedback"]
      );
    }
    return draft;
  }

  public removeDraft(commentId: string): void {
    const drafts = this.state.drafts.filter((d) => d.commentId !== commentId);
    saveDrafts(this.snapshot.sessionId, this.snapshot.topicId, this.state.activeRevId, drafts);
    this.patch({ drafts, feedbackExportNotice: null }, ["drafts", "feedback"]);
  }

  public markDraftsCopied(
    commentIds: string[],
    originRevId?: string,
    notice?: string
  ): void {
    const targetRevId = originRevId ?? this.state.activeRevId;
    const idSet = new Set(commentIds);
    const isActiveRev = targetRevId === this.state.activeRevId;
    const baseDrafts = isActiveRev
      ? this.state.drafts
      : loadDrafts(this.snapshot.sessionId, this.snapshot.topicId, targetRevId);
    const drafts = baseDrafts.map((d) =>
      idSet.has(d.commentId) ? { ...d, state: "copied" as const } : d
    );
    saveDrafts(this.snapshot.sessionId, this.snapshot.topicId, targetRevId, drafts);
    if (isActiveRev) {
      this.patch(
        { drafts, feedbackExportNotice: notice ?? null },
        ["drafts", "feedback"]
      );
    }
  }

  public setSearchOpen(open: boolean): void {
    if (this.state.searchOpen === open) return;
    this.patch({ searchOpen: open }, ["search"]);
  }

  public toggleRailCollapsed(): void {
    const next = !this.state.railCollapsed;
    storageSet(RAIL_STORAGE_KEY, String(next));
    this.patch({ railCollapsed: next }, ["rail"]);
  }

  public setMobileRailOpen(open: boolean): void {
    if (this.state.mobileRailOpen === open) return;
    this.patch({ mobileRailOpen: open }, ["rail"]);
  }

  public setThemePreference(pref: ThemePreference): void {
    storageSet(THEME_STORAGE_KEY, pref);
    this.patch(
      {
        themePreference: pref,
        resolvedTheme: resolveTheme(pref),
      },
      ["theme"]
    );
  }

  public cycleThemePreference(): void {
    const order: ThemePreference[] = ["light", "dark", "system"];
    const idx = order.indexOf(this.state.themePreference);
    const next = order[(idx + 1) % order.length] ?? "light";
    this.setThemePreference(next);
  }

  public setActiveSection(sectionId: string | null): void {
    if (this.state.activeSectionId === sectionId) return;
    this.patch({ activeSectionId: sectionId }, ["scrollspy"]);
  }

  private applyLocationHash(): void {
    if (typeof window === "undefined") return;
    const parsed = parseHash(window.location.hash);
    const rev = this.findRevision(parsed.rev ?? this.state.activeRevId) ?? this.getActiveRevision();
    const revChanged = rev.revId !== this.state.activeRevId;
    let activePageId = parsed.page && rev.pages.some((p) => p.pageId === parsed.page)
      ? parsed.page
      : rev.pages.some((p) => p.pageId === this.state.activePageId)
        ? this.state.activePageId
        : (rev.pages[0]?.pageId ?? "overview");

    let selectedTargetId: string | null = null;
    let missingTargetId: string | null = null;
    let inspectorOpen = this.state.inspectorOpen;

    if (parsed.target) {
      const target = rev.targets[parsed.target];
      if (target) {
        selectedTargetId = target.targetId;
        inspectorOpen = true;
        if (rev.pages.some((p) => p.pageId === target.pageId)) {
          activePageId = target.pageId;
        }
      } else {
        missingTargetId = parsed.target;
        inspectorOpen = false;
      }
    } else {
      inspectorOpen = false;
    }

    const drafts = revChanged
      ? loadDrafts(this.snapshot.sessionId, this.snapshot.topicId, rev.revId)
      : this.state.drafts;
    const nextPrefill = revChanged && !this.state.feedbackOpen ? null : this.state.feedbackPrefill;

    this.patch(
      {
        activeRevId: rev.revId,
        activePageId,
        selectedTargetId,
        missingTargetId,
        inspectorOpen,
        feedbackPrefill: nextPrefill,
        feedbackExportNotice: revChanged ? null : this.state.feedbackExportNotice,
        drafts,
      },
      revChanged ? ["rev", "page", "target", "inspector", "drafts"] : ["page", "target", "inspector"]
    );
  }

  private syncHash(replace: boolean): void {
    if (typeof window === "undefined") return;
    const targetForHash = this.state.selectedTargetId ?? this.state.missingTargetId;
    const nextHash = formatHash(this.state.activeRevId, this.state.activePageId, targetForHash);
    if (window.location.hash === nextHash) return;
    try {
      if (replace && typeof window.history?.replaceState === "function") {
        window.history.replaceState(null, "", nextHash);
      } else {
        window.location.hash = nextHash;
      }
    } catch {
      window.location.hash = nextHash;
    }
  }

  private syncRootAttributes(): void {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.setAttribute("data-theme", this.state.resolvedTheme);
    root.setAttribute("data-rail-collapsed", String(this.state.railCollapsed));
    root.setAttribute("data-inspector-open", String(this.state.inspectorOpen));
    root.setAttribute("data-feedback-open", String(this.state.feedbackOpen));
    root.setAttribute("data-rev", this.state.activeRevId);
  }

  private patch(partial: Partial<WorkbenchState>, keys: string[]): void {
    this.state = { ...this.state, ...partial };
    this.syncRootAttributes();
    const changed = new Set(keys);
    for (const listener of this.listeners) {
      listener(this.state, changed);
    }
  }
}
