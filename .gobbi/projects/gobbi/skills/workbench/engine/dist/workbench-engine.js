(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  function __accessProp(key) {
    return this[key];
  }
  var __toCommonJS = (from) => {
    var entry = (__moduleCache ??= new WeakMap).get(from), desc;
    if (entry)
      return entry;
    entry = __defProp({}, "__esModule", { value: true });
    if (from && typeof from === "object" || typeof from === "function") {
      for (var key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(entry, key))
          __defProp(entry, key, {
            get: __accessProp.bind(from, key),
            enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
          });
    }
    __moduleCache.set(from, entry);
    return entry;
  };
  var __moduleCache;
  var __returnValue = (v) => v;
  function __exportSetter(name, newValue) {
    this[name] = __returnValue.bind(null, newValue);
  }
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, {
        get: all[name],
        enumerable: true,
        configurable: true,
        set: __exportSetter.bind(all, name)
      });
  };

  // src/main.ts
  var exports_main = {};
  __export(exports_main, {
    mountWorkbench: () => mountWorkbench,
    bootFromDocument: () => bootFromDocument
  });

  // src/state.ts
  var THEME_STORAGE_KEY = "gobbi-wb:theme";
  var RAIL_STORAGE_KEY = "gobbi-wb:rail-collapsed";
  var memoryStorage = new Map;
  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStorage.get(key) ?? null;
    }
  }
  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memoryStorage.set(key, value);
    }
  }
  function draftsStorageKey(sessionId, topicId, revId) {
    return `gobbi-wb:${sessionId}:${topicId}:${revId}`;
  }
  function resolveTheme(pref) {
    if (pref === "light" || pref === "dark") {
      return pref;
    }
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  }
  function loadDrafts(sessionId, topicId, revId) {
    const raw = storageGet(draftsStorageKey(sessionId, topicId, revId));
    if (!raw)
      return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed))
        return [];
      return parsed.filter((item) => typeof item === "object" && item !== null && typeof item.commentId === "string" && typeof item.targetId === "string" && typeof item.requestText === "string" && item.sessionId === sessionId && item.topicId === topicId && item.rev === revId);
    } catch {
      return [];
    }
  }
  function saveDrafts(sessionId, topicId, revId, drafts) {
    const scoped = drafts.filter((d) => d.sessionId === sessionId && d.topicId === topicId && d.rev === revId);
    storageSet(draftsStorageKey(sessionId, topicId, revId), JSON.stringify(scoped));
  }
  function parseHash(hash) {
    const clean = hash.replace(/^#/, "").trim();
    if (!clean)
      return {};
    const params = new URLSearchParams(clean);
    const rev = params.get("rev") ?? undefined;
    const page = params.get("page") ?? undefined;
    const target = params.get("target") ?? undefined;
    return {
      rev: rev || undefined,
      page: page || undefined,
      target: target || undefined
    };
  }
  function formatHash(revId, pageId, targetId) {
    const parts = [
      `rev=${encodeURIComponent(revId)}`,
      `page=${encodeURIComponent(pageId)}`
    ];
    if (targetId) {
      parts.push(`target=${encodeURIComponent(targetId)}`);
    }
    return `#${parts.join("&")}`;
  }
  function statusToTone(status) {
    if (!status)
      return "neutral";
    const s = status.toLowerCase();
    if (s === "ok" || s === "passed" || s === "ready" || s === "done" || s === "complete" || s === "accepted" || s === "accept" || s === "locked" || s === "resolved" || s === "fixed") {
      return "ok";
    }
    if (s === "wait" || s === "open" || s === "pending" || s === "in-progress" || s === "revise" || s === "warning" || s === "partial" || s === "received" || s === "copied" || s === "re-anchor-needed") {
      return "wait";
    }
    if (s === "stop" || s === "fail" || s === "failed" || s === "blocked" || s === "blocker" || s === "overturned" || s === "reject" || s === "rejected" || s === "high" || s === "stale-needs-rerun") {
      return "stop";
    }
    if (s === "queued" || s === "planned" || s === "not run" || s === "not-run" || s === "inconclusive" || s === "deferred" || s === "neutral" || s === "skipped") {
      return "neutral";
    }
    return "neutral";
  }
  function statusClass(status) {
    return `wb-status-${statusToTone(status)}`;
  }
  var RUNTIME_SVG_NS = "http://www.w3.org/2000/svg";
  function matchRuntimeIconToken(raw) {
    if (!raw || typeof raw !== "string")
      return null;
    const s = raw.trim().toLowerCase();
    if (!s)
      return null;
    if (s.includes("claude") || s.includes("anthropic"))
      return "wb-rt-claude";
    if (s.includes("antigravity") || s.includes("gemini"))
      return "wb-rt-antigravity";
    if (s.includes("codex") || s.includes("openai") || s.includes("gpt") || /\bo[134](?:-|\b)/.test(s)) {
      return "wb-rt-codex";
    }
    if (s.includes("grok") || s.includes("xai") || s.includes("x.ai"))
      return "wb-rt-grok";
    return null;
  }
  function runtimeIconId(value, fallback) {
    return matchRuntimeIconToken(value) ?? matchRuntimeIconToken(fallback);
  }
  function createRuntimeIcon(value, size = 14, fallback) {
    const id = runtimeIconId(value, fallback);
    if (!id || typeof document === "undefined")
      return null;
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
  function formatAgentAttribution(agent, fallbackOwner) {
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
    return typeLabel ? `${typeLabel} · unverified` : fallbackOwner?.trim() ?? "unverified";
  }
  function buildSearchIndex(revision) {
    const entries = [];
    const seen = new Set;
    for (const page of revision.pages) {
      entries.push({
        id: `page:${page.pageId}`,
        kind: "page",
        title: page.title,
        subtitle: page.pageCode ? `${page.pageCode} · ${page.productArea ?? page.kind}` : page.productArea ? `${page.kind} · ${page.productArea}` : page.kind,
        pageId: page.pageId,
        keywords: `${page.title} ${page.pageCode ?? ""} ${page.navLabel ?? ""} ${page.productArea ?? ""} ${page.kind}`.toLowerCase()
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
              keywords: `${g.title} ${g.question ?? g.prompt} ${g.rationale ?? ""} ${g.targetId} ${g.options.map((o) => o.label).join(" ")}`.toLowerCase()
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
                keywords: `${task.taskId} ${task.title} ${task.targetId} ${task.summary ?? ""} ${agentText} ${task.owner ?? ""}`.toLowerCase()
              });
            }
          }
        } else if (section.kind === "ledger") {
          const variant = section.ledger.variant;
          const kind = variant === "issues" ? "issue" : variant === "risks" ? "risk" : variant === "outputs" ? "output" : variant === "decisions" ? "decision" : "check";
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
                keywords: `${row.rowId} ${row.title} ${row.targetId} ${row.category ?? ""} ${row.sourcePath ?? ""} ${row.evidence ?? ""}`.toLowerCase()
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
                  keywords: `${mod.name} ${mod.path} ${mod.layer ?? ""} ${sym.name} ${sym.kind} ${sym.extends ?? ""} ${sym.summary} ${sym.anchor} ${methodsText}`.toLowerCase()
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
            target.ontology?.definition ?? ""
          ].join(" ").toLowerCase()
        });
      }
    }
    return entries;
  }

  class WorkbenchStore {
    snapshot;
    state;
    listeners = new Set;
    searchCache = new Map;
    mediaQuery = null;
    handleHashBound;
    handleThemeMediaBound;
    constructor(snapshot) {
      this.snapshot = snapshot;
      const savedTheme = storageGet(THEME_STORAGE_KEY);
      const themePreference = savedTheme === "light" || savedTheme === "dark" || savedTheme === "system" ? savedTheme : "system";
      const railCollapsed = storageGet(RAIL_STORAGE_KEY) === "true";
      const parsed = parseHash(typeof window !== "undefined" ? window.location.hash : "");
      const initialRev = this.findRevision(parsed.rev ?? snapshot.activeRev) ?? snapshot.revisions[0];
      if (!initialRev) {
        throw new Error("Snapshot contains zero revisions.");
      }
      const firstPage = initialRev.pages.find((p) => p.kind === "overview")?.pageId ?? initialRev.pages[0]?.pageId ?? "overview";
      let activePageId = firstPage;
      let selectedTargetId = null;
      let missingTargetId = null;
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
        drafts: loadDrafts(snapshot.sessionId, snapshot.topicId, initialRev.revId)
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
    destroy() {
      if (typeof window !== "undefined") {
        window.removeEventListener("hashchange", this.handleHashBound);
      }
      if (this.mediaQuery) {
        this.mediaQuery.removeEventListener("change", this.handleThemeMediaBound);
      }
      this.listeners.clear();
    }
    getState() {
      return this.state;
    }
    subscribe(listener) {
      this.listeners.add(listener);
      return () => {
        this.listeners.delete(listener);
      };
    }
    findRevision(revId) {
      return this.snapshot.revisions.find((r) => r.revId === revId);
    }
    getRevisionById(revId) {
      return this.findRevision(revId);
    }
    getActiveRevision() {
      const rev = this.findRevision(this.state.activeRevId) ?? this.snapshot.revisions[0];
      if (!rev) {
        throw new Error("Active revision missing.");
      }
      return rev;
    }
    getActivePage() {
      const rev = this.getActiveRevision();
      const page = rev.pages.find((p) => p.pageId === this.state.activePageId) ?? rev.pages[0];
      if (!page) {
        throw new Error(`Revision ${rev.revId} contains no pages.`);
      }
      return page;
    }
    getTarget(targetId) {
      if (!targetId)
        return null;
      return this.getActiveRevision().targets[targetId] ?? null;
    }
    getDispositionsForRevision(revId) {
      const rev = revId ? this.findRevision(revId) : this.getActiveRevision();
      return rev?.feedbackDispositions ?? [];
    }
    getSearchIndex() {
      const rev = this.getActiveRevision();
      let cached = this.searchCache.get(rev.revId);
      if (!cached) {
        cached = buildSearchIndex(rev);
        this.searchCache.set(rev.revId, cached);
      }
      return cached;
    }
    switchRevision(revId) {
      const nextRev = this.findRevision(revId);
      if (!nextRev || nextRev.revId === this.state.activeRevId)
        return;
      const currentTargetId = this.state.selectedTargetId;
      let activePageId = nextRev.pages.some((p) => p.pageId === this.state.activePageId) ? this.state.activePageId : nextRev.pages[0]?.pageId ?? "overview";
      let selectedTargetId = null;
      let missingTargetId = null;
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
      this.patch({
        activeRevId: nextRev.revId,
        activePageId,
        selectedTargetId,
        missingTargetId,
        inspectorOpen,
        activeSectionId: null,
        feedbackPrefill: nextPrefill,
        feedbackExportNotice: null,
        drafts
      }, ["rev", "page", "target", "inspector", "drafts"]);
      this.syncHash(false);
    }
    navigatePage(pageId, sectionId) {
      const rev = this.getActiveRevision();
      if (!rev.pages.some((p) => p.pageId === pageId))
        return;
      const currentTarget = this.state.selectedTargetId ? rev.targets[this.state.selectedTargetId] ?? null : null;
      const clearStaleTarget = Boolean(this.state.selectedTargetId) && (!currentTarget || currentTarget.pageId !== pageId);
      const clearMissingTarget = Boolean(this.state.missingTargetId) && pageId !== this.state.activePageId;
      const partial = {
        activePageId: pageId,
        mobileRailOpen: false,
        activeSectionId: sectionId ?? null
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
    selectTarget(targetId, openInspector = true) {
      const rev = this.getActiveRevision();
      const target = rev.targets[targetId];
      if (!target) {
        this.patch({
          selectedTargetId: null,
          missingTargetId: targetId,
          inspectorOpen: false
        }, ["target", "inspector"]);
        this.syncHash(false);
        return;
      }
      const pageChanged = target.pageId !== this.state.activePageId && rev.pages.some((p) => p.pageId === target.pageId);
      this.patch({
        activePageId: pageChanged ? target.pageId : this.state.activePageId,
        selectedTargetId: target.targetId,
        missingTargetId: null,
        inspectorOpen: openInspector,
        mobileRailOpen: false
      }, pageChanged ? ["page", "target", "inspector", "rail"] : ["target", "inspector"]);
      this.syncHash(false);
    }
    clearMissingTarget() {
      if (!this.state.missingTargetId)
        return;
      this.patch({ missingTargetId: null }, ["target"]);
      this.syncHash(true);
    }
    setInspectorOpen(open) {
      if (this.state.inspectorOpen === open)
        return;
      this.patch({ inspectorOpen: open }, ["inspector"]);
    }
    buildDefaultPrefill() {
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
          intent: "change"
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
        intent: "change"
      };
    }
    openFeedback(prefill, tab) {
      const resolvedPrefill = prefill ? { ...prefill, composerRev: prefill.composerRev || this.state.activeRevId } : this.state.feedbackPrefill ?? this.buildDefaultPrefill();
      this.patch({
        feedbackOpen: true,
        feedbackTab: tab ?? (prefill ? "drafts" : this.state.feedbackTab),
        feedbackPrefill: resolvedPrefill,
        feedbackExportNotice: null
      }, ["feedback"]);
    }
    openFeedbackForTarget(targetId, intent = "change", quote, requestText) {
      const revId = this.state.activeRevId;
      const target = this.getTarget(targetId);
      const activePage = this.getActivePage();
      const prefill = target ? {
        composerRev: revId,
        targetId: target.targetId,
        artifactId: target.artifactId,
        targetLabel: target.label,
        pageId: target.pageId,
        sourcePath: target.sourcePath,
        sourceLine: target.sourceLine,
        quote: quote ?? target.quote,
        intent,
        requestText
      } : {
        composerRev: revId,
        targetId,
        artifactId: activePage.pageId,
        targetLabel: targetId,
        pageId: activePage.pageId,
        quote,
        intent,
        requestText
      };
      this.openFeedback(prefill, "drafts");
    }
    updateFeedbackPrefillDraft(updates) {
      const base = this.state.feedbackPrefill ?? this.buildDefaultPrefill();
      this.state = {
        ...this.state,
        feedbackPrefill: {
          ...base,
          ...updates
        }
      };
    }
    reanchorFeedbackComposerToActiveRev() {
      const activeRev = this.getActiveRevision();
      const activePage = this.getActivePage();
      const prev = this.state.feedbackPrefill;
      const nextTarget = prev ? activeRev.targets[prev.targetId] : undefined;
      const pageTarget = activeRev.targets[activePage.pageId];
      const reanchored = nextTarget ? {
        composerRev: activeRev.revId,
        targetId: nextTarget.targetId,
        artifactId: nextTarget.artifactId,
        targetLabel: nextTarget.label,
        pageId: nextTarget.pageId,
        sourcePath: nextTarget.sourcePath,
        sourceLine: nextTarget.sourceLine,
        quote: nextTarget.quote,
        intent: prev?.intent ?? "change",
        requestText: prev?.requestText
      } : {
        composerRev: activeRev.revId,
        targetId: pageTarget?.targetId ?? activePage.pageId,
        artifactId: pageTarget?.artifactId ?? activePage.pageId,
        targetLabel: pageTarget?.label ?? activePage.title,
        pageId: activePage.pageId,
        sourcePath: pageTarget?.sourcePath,
        sourceLine: pageTarget?.sourceLine,
        quote: pageTarget?.quote ?? activePage.title,
        intent: prev?.intent ?? "change",
        requestText: prev?.requestText
      };
      this.patch({
        feedbackPrefill: reanchored,
        feedbackExportNotice: null
      }, ["feedback"]);
    }
    setFeedbackOpen(open) {
      if (this.state.feedbackOpen === open)
        return;
      if (open) {
        const prefill = this.state.feedbackPrefill ?? this.buildDefaultPrefill();
        this.patch({
          feedbackOpen: true,
          feedbackPrefill: prefill,
          feedbackExportNotice: null
        }, ["feedback"]);
      } else {
        this.patch({
          feedbackOpen: false,
          feedbackPrefill: null,
          feedbackExportNotice: null
        }, ["feedback"]);
      }
    }
    setFeedbackTab(tab) {
      if (this.state.feedbackTab === tab)
        return;
      this.patch({ feedbackTab: tab }, ["feedback"]);
    }
    clearFeedbackPrefill() {
      this.patch({ feedbackPrefill: null }, ["feedback"]);
    }
    addDraft(input) {
      const revId = input.rev ?? this.state.feedbackPrefill?.composerRev ?? this.state.activeRevId;
      const isActiveRev = revId === this.state.activeRevId;
      const baseDrafts = isActiveRev ? this.state.drafts : loadDrafts(this.snapshot.sessionId, this.snapshot.topicId, revId);
      const seq = baseDrafts.length + 1;
      const stamp = Date.now().toString(36).slice(-4);
      const draft = {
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
        state: "draft"
      };
      const nextRevDrafts = [...baseDrafts, draft];
      saveDrafts(this.snapshot.sessionId, this.snapshot.topicId, revId, nextRevDrafts);
      if (isActiveRev) {
        this.patch({
          drafts: nextRevDrafts,
          feedbackPrefill: this.buildDefaultPrefill(),
          feedbackExportNotice: null
        }, ["drafts", "feedback"]);
      } else {
        this.patch({
          feedbackPrefill: this.buildDefaultPrefill(),
          feedbackExportNotice: `Saved draft ${draft.commentId} under origin revision ${revId}. Switch to ${revId} to view or export it.`
        }, ["feedback"]);
      }
      return draft;
    }
    removeDraft(commentId) {
      const drafts = this.state.drafts.filter((d) => d.commentId !== commentId);
      saveDrafts(this.snapshot.sessionId, this.snapshot.topicId, this.state.activeRevId, drafts);
      this.patch({ drafts, feedbackExportNotice: null }, ["drafts", "feedback"]);
    }
    markDraftsCopied(commentIds, originRevId, notice) {
      const targetRevId = originRevId ?? this.state.activeRevId;
      const idSet = new Set(commentIds);
      const isActiveRev = targetRevId === this.state.activeRevId;
      const baseDrafts = isActiveRev ? this.state.drafts : loadDrafts(this.snapshot.sessionId, this.snapshot.topicId, targetRevId);
      const drafts = baseDrafts.map((d) => idSet.has(d.commentId) ? { ...d, state: "copied" } : d);
      saveDrafts(this.snapshot.sessionId, this.snapshot.topicId, targetRevId, drafts);
      if (isActiveRev) {
        this.patch({ drafts, feedbackExportNotice: notice ?? null }, ["drafts", "feedback"]);
      }
    }
    setSearchOpen(open) {
      if (this.state.searchOpen === open)
        return;
      this.patch({ searchOpen: open }, ["search"]);
    }
    toggleRailCollapsed() {
      const next = !this.state.railCollapsed;
      storageSet(RAIL_STORAGE_KEY, String(next));
      this.patch({ railCollapsed: next }, ["rail"]);
    }
    setMobileRailOpen(open) {
      if (this.state.mobileRailOpen === open)
        return;
      this.patch({ mobileRailOpen: open }, ["rail"]);
    }
    setThemePreference(pref) {
      storageSet(THEME_STORAGE_KEY, pref);
      this.patch({
        themePreference: pref,
        resolvedTheme: resolveTheme(pref)
      }, ["theme"]);
    }
    cycleThemePreference() {
      const order = ["light", "dark", "system"];
      const idx = order.indexOf(this.state.themePreference);
      const next = order[(idx + 1) % order.length] ?? "light";
      this.setThemePreference(next);
    }
    setActiveSection(sectionId) {
      if (this.state.activeSectionId === sectionId)
        return;
      this.patch({ activeSectionId: sectionId }, ["scrollspy"]);
    }
    applyLocationHash() {
      if (typeof window === "undefined")
        return;
      const parsed = parseHash(window.location.hash);
      const rev = this.findRevision(parsed.rev ?? this.state.activeRevId) ?? this.getActiveRevision();
      const revChanged = rev.revId !== this.state.activeRevId;
      let activePageId = parsed.page && rev.pages.some((p) => p.pageId === parsed.page) ? parsed.page : rev.pages.some((p) => p.pageId === this.state.activePageId) ? this.state.activePageId : rev.pages[0]?.pageId ?? "overview";
      let selectedTargetId = null;
      let missingTargetId = null;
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
      const drafts = revChanged ? loadDrafts(this.snapshot.sessionId, this.snapshot.topicId, rev.revId) : this.state.drafts;
      const nextPrefill = revChanged && !this.state.feedbackOpen ? null : this.state.feedbackPrefill;
      this.patch({
        activeRevId: rev.revId,
        activePageId,
        selectedTargetId,
        missingTargetId,
        inspectorOpen,
        feedbackPrefill: nextPrefill,
        feedbackExportNotice: revChanged ? null : this.state.feedbackExportNotice,
        drafts
      }, revChanged ? ["rev", "page", "target", "inspector", "drafts"] : ["page", "target", "inspector"]);
    }
    syncHash(replace) {
      if (typeof window === "undefined")
        return;
      const targetForHash = this.state.selectedTargetId ?? this.state.missingTargetId;
      const nextHash = formatHash(this.state.activeRevId, this.state.activePageId, targetForHash);
      if (window.location.hash === nextHash)
        return;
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
    syncRootAttributes() {
      if (typeof document === "undefined")
        return;
      const root = document.documentElement;
      root.setAttribute("data-theme", this.state.resolvedTheme);
      root.setAttribute("data-rail-collapsed", String(this.state.railCollapsed));
      root.setAttribute("data-inspector-open", String(this.state.inspectorOpen));
      root.setAttribute("data-feedback-open", String(this.state.feedbackOpen));
      root.setAttribute("data-rev", this.state.activeRevId);
    }
    patch(partial, keys) {
      this.state = { ...this.state, ...partial };
      this.syncRootAttributes();
      const changed = new Set(keys);
      for (const listener of this.listeners) {
        listener(this.state, changed);
      }
    }
  }

  // src/svg-diagram.ts
  var SVG_NS = "http://www.w3.org/2000/svg";
  var FILLET_RADIUS = 5;
  var BRIDGE_RADIUS = 5;
  function svgEl(tag, attrs) {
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
  function prefersReducedMotion() {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function resolveSideNames(from, to, fromSide, toSide) {
    const fcx = from.x + from.w / 2;
    const fcy = from.y + from.h / 2;
    const tcx = to.x + to.w / 2;
    const tcy = to.y + to.h / 2;
    const dx = tcx - fcx;
    const dy = tcy - fcy;
    const resolvedFrom = fromSide ?? (Math.abs(dx) >= Math.abs(dy) ? dx >= 0 ? "right" : "left" : dy >= 0 ? "bottom" : "top");
    const resolvedTo = toSide ?? (Math.abs(dx) >= Math.abs(dy) ? dx >= 0 ? "left" : "right" : dy >= 0 ? "top" : "bottom");
    return { fromSide: resolvedFrom, toSide: resolvedTo };
  }
  function chooseSides(from, to, fromSide, toSide) {
    const sides = resolveSideNames(from, to, fromSide, toSide);
    return {
      from: anchorPoint(from, sides.fromSide),
      to: anchorPoint(to, sides.toSide)
    };
  }
  function anchorPoint(node, side, offset = 0) {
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
  function simplifyCollinear(points) {
    const deduped = [];
    for (const pt of points) {
      const prev = deduped[deduped.length - 1];
      if (!prev || Math.abs(prev.x - pt.x) > 0.5 || Math.abs(prev.y - pt.y) > 0.5) {
        deduped.push({ x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 });
      }
    }
    if (deduped.length <= 2)
      return deduped;
    const out = [deduped[0]];
    for (let i = 1;i < deduped.length - 1; i++) {
      const a = out[out.length - 1];
      const b = deduped[i];
      const c = deduped[i + 1];
      const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
      const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
      if (!sameX && !sameY) {
        out.push(b);
      }
    }
    out.push(deduped[deduped.length - 1]);
    return out;
  }
  function computeOrthogonalPoints(from, to, edge, fromOverride, toOverride) {
    const defaultAnchors = chooseSides(from, to, edge.fromSide, edge.toSide);
    const a = fromOverride ?? defaultAnchors.from;
    const b = toOverride ?? defaultAnchors.to;
    if (edge.waypoints && edge.waypoints.length > 0) {
      const wp = edge.waypoints;
      const pts2 = [{ x: a.x, y: a.y }];
      const isFromH2 = a.side === "left" || a.side === "right";
      const isToH2 = b.side === "left" || b.side === "right";
      const wp0 = wp[0];
      if (Math.abs(a.x - wp0.x) > 0.5 && Math.abs(a.y - wp0.y) > 0.5) {
        pts2.push(isFromH2 ? { x: wp0.x, y: a.y } : { x: a.x, y: wp0.y });
      }
      for (const p of wp) {
        pts2.push({ x: p.x, y: p.y });
      }
      const wpLast = wp[wp.length - 1];
      if (Math.abs(wpLast.x - b.x) > 0.5 && Math.abs(wpLast.y - b.y) > 0.5) {
        pts2.push(isToH2 ? { x: wpLast.x, y: b.y } : { x: b.x, y: wpLast.y });
      }
      pts2.push({ x: b.x, y: b.y });
      return simplifyCollinear(pts2);
    }
    const pts = [{ x: a.x, y: a.y }];
    const isFromH = a.side === "left" || a.side === "right";
    const isToH = b.side === "left" || b.side === "right";
    const stub = 18;
    if (isFromH && isToH) {
      const forward = a.side === "right" && b.x > a.x + 12 || a.side === "left" && b.x < a.x - 12;
      if (forward) {
        const midX = (a.x + b.x) / 2;
        pts.push({ x: midX, y: a.y }, { x: midX, y: b.y });
      } else {
        const outA = a.side === "right" ? a.x + stub : a.x - stub;
        const outB = b.side === "right" ? b.x + stub : b.x - stub;
        const midY = (a.y + b.y) / 2 + (Math.abs(a.y - b.y) < 20 ? -44 : 0);
        pts.push({ x: outA, y: a.y }, { x: outA, y: midY }, { x: outB, y: midY }, { x: outB, y: b.y });
      }
    } else if (!isFromH && !isToH) {
      const forward = a.side === "bottom" && b.y > a.y + 12 || a.side === "top" && b.y < a.y - 12;
      if (forward) {
        const midY = (a.y + b.y) / 2;
        pts.push({ x: a.x, y: midY }, { x: b.x, y: midY });
      } else {
        const outA = a.side === "bottom" ? a.y + stub : a.y - stub;
        const outB = b.side === "bottom" ? b.y + stub : b.y - stub;
        const midX = (a.x + b.x) / 2 + (Math.abs(a.x - b.x) < 20 ? 52 : 0);
        pts.push({ x: a.x, y: outA }, { x: midX, y: outA }, { x: midX, y: outB }, { x: b.x, y: outB });
      }
    } else if (isFromH && !isToH) {
      pts.push({ x: b.x, y: a.y });
    } else {
      pts.push({ x: a.x, y: b.y });
    }
    pts.push({ x: b.x, y: b.y });
    return simplifyCollinear(pts);
  }
  function computeAllEdgePolylines(edges, nodeMap) {
    const resolved = edges.map((e) => {
      const fn = nodeMap.get(e.from);
      const tn = nodeMap.get(e.to);
      if (!fn || !tn)
        return null;
      const sides = resolveSideNames(fn, tn, e.fromSide, e.toSide);
      return { from: fn, to: tn, fromSide: sides.fromSide, toSide: sides.toSide };
    });
    const portGroups = new Map;
    resolved.forEach((info, idx) => {
      if (!info)
        return;
      const e = edges[idx];
      const fcx = info.from.x + info.from.w / 2;
      const fcy = info.from.y + info.from.h / 2;
      const tcx = info.to.x + info.to.w / 2;
      const tcy = info.to.y + info.to.h / 2;
      const fromH = info.fromSide === "left" || info.fromSide === "right";
      const toH = info.toSide === "left" || info.toSide === "right";
      const dirRank = Math.abs(tcx - fcx) >= Math.abs(tcy - fcy) ? tcx >= fcx ? -1 : 1 : tcy >= fcy ? -1 : 1;
      const outKey = `${e.from}:${info.fromSide}`;
      const outList = portGroups.get(outKey) ?? [];
      outList.push({
        edgeIdx: idx,
        isFrom: true,
        otherCoord: fromH ? tcy : tcx,
        dirRank
      });
      portGroups.set(outKey, outList);
      const inKey = `${e.to}:${info.toSide}`;
      const inList = portGroups.get(inKey) ?? [];
      inList.push({
        edgeIdx: idx,
        isFrom: false,
        otherCoord: toH ? fcy : fcx,
        dirRank
      });
      portGroups.set(inKey, inList);
    });
    const fromAnchors = new Array(edges.length);
    const toAnchors = new Array(edges.length);
    for (const slots of portGroups.values()) {
      slots.sort((a, b) => {
        if (Math.abs(a.otherCoord - b.otherCoord) > 0.5)
          return a.otherCoord - b.otherCoord;
        if (a.dirRank !== b.dirRank)
          return a.dirRank - b.dirRank;
        if (a.isFrom !== b.isFrom)
          return a.isFrom ? -1 : 1;
        return a.edgeIdx - b.edgeIdx;
      });
      const count = slots.length;
      slots.forEach((slot, rank) => {
        const info = resolved[slot.edgeIdx];
        if (!info)
          return;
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
    const placedVCorridors = [];
    const placedHCorridors = [];
    const CORRIDOR_STEP = 12;
    return edges.map((edge, idx) => {
      const info = resolved[idx];
      if (!info)
        return [];
      const pts = computeOrthogonalPoints(info.from, info.to, edge, fromAnchors[idx], toAnchors[idx]);
      if (edge.waypoints && edge.waypoints.length > 0) {
        return pts;
      }
      if (pts.length === 4) {
        const p0 = pts[0];
        const p1 = pts[1];
        const p2 = pts[2];
        const p3 = pts[3];
        const isMidVertical = Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p1.y - p2.y) > 2;
        const isMidHorizontal = Math.abs(p1.y - p2.y) < 0.5 && Math.abs(p1.x - p2.x) > 2;
        if (isMidVertical) {
          const yMin = Math.min(p1.y, p2.y);
          const yMax = Math.max(p1.y, p2.y);
          const minBound = Math.min(p0.x, p3.x) + 10;
          const maxBound = Math.max(p0.x, p3.x) - 10;
          const overlapsV = (cx) => placedVCorridors.some((c) => Math.abs(c.x - cx) <= 4 && Math.min(yMax, c.yMax) > Math.max(yMin, c.yMin) + 2);
          let chosenX = p1.x;
          if (overlapsV(chosenX)) {
            for (let k = 1;k <= 8; k++) {
              const delta = Math.ceil(k / 2) * CORRIDOR_STEP * (k % 2 === 1 ? 1 : -1);
              const cand = Math.round((p1.x + delta) * 10) / 10;
              if (maxBound > minBound && (cand < minBound || cand > maxBound))
                continue;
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
              p3
            ]);
          }
        } else if (isMidHorizontal) {
          const xMin = Math.min(p1.x, p2.x);
          const xMax = Math.max(p1.x, p2.x);
          const minBound = Math.min(p0.y, p3.y) + 10;
          const maxBound = Math.max(p0.y, p3.y) - 10;
          const overlapsH = (cy) => placedHCorridors.some((c) => Math.abs(c.y - cy) <= 4 && Math.min(xMax, c.xMax) > Math.max(xMin, c.xMin) + 2);
          let chosenY = p1.y;
          if (overlapsH(chosenY)) {
            for (let k = 1;k <= 8; k++) {
              const delta = Math.ceil(k / 2) * CORRIDOR_STEP * (k % 2 === 1 ? 1 : -1);
              const cand = Math.round((p1.y + delta) * 10) / 10;
              if (maxBound > minBound && (cand < minBound || cand > maxBound))
                continue;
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
              p3
            ]);
          }
        }
      }
      return pts;
    });
  }
  function collectVerticalSegments(polylines) {
    const segs = [];
    polylines.forEach((pts, edgeIndex) => {
      for (let i = 0;i < pts.length - 1; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        if (Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p1.y - p2.y) > 4) {
          segs.push({
            edgeIndex,
            x: p1.x,
            yMin: Math.min(p1.y, p2.y),
            yMax: Math.max(p1.y, p2.y)
          });
        }
      }
    });
    return segs;
  }
  function buildFilletedOrthogonalPath(pts, edgeIndex, verticalSegments, filletRadius = FILLET_RADIUS) {
    if (pts.length < 2)
      return "";
    const first = pts[0];
    const commands = [`M ${first.x} ${first.y}`];
    const emitSegmentWithBridges = (from, to) => {
      const isHorizontal = Math.abs(from.y - to.y) < 0.5 && Math.abs(from.x - to.x) > BRIDGE_RADIUS * 3;
      if (!isHorizontal) {
        commands.push(`L ${to.x} ${to.y}`);
        return;
      }
      const dir = to.x > from.x ? 1 : -1;
      const xMin = Math.min(from.x, to.x) + BRIDGE_RADIUS + 4;
      const xMax = Math.max(from.x, to.x) - BRIDGE_RADIUS - 4;
      const y = from.y;
      const crossings = verticalSegments.filter((v) => v.edgeIndex !== edgeIndex && v.x > xMin && v.x < xMax && y > v.yMin + 4 && y < v.yMax - 4).map((v) => v.x).sort((a, b) => dir > 0 ? a - b : b - a);
      if (crossings.length === 0) {
        commands.push(`L ${to.x} ${to.y}`);
        return;
      }
      let cursorX = from.x;
      for (const cx of crossings) {
        const preX = cx - dir * BRIDGE_RADIUS;
        const postX = cx + dir * BRIDGE_RADIUS;
        if (dir > 0 && preX <= cursorX + 1 || dir < 0 && preX >= cursorX - 1) {
          continue;
        }
        commands.push(`L ${preX} ${y}`);
        const sweep = dir > 0 ? 1 : 0;
        commands.push(`A ${BRIDGE_RADIUS} ${BRIDGE_RADIUS} 0 0 ${sweep} ${postX} ${y}`);
        cursorX = postX;
      }
      commands.push(`L ${to.x} ${to.y}`);
    };
    let curStart = first;
    for (let i = 1;i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const next = pts[i + 1];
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
      const entry = {
        x: curr.x - v1x / len1 * r,
        y: curr.y - v1y / len1 * r
      };
      const exit = {
        x: curr.x + v2x / len2 * r,
        y: curr.y + v2y / len2 * r
      };
      emitSegmentWithBridges(curStart, entry);
      commands.push(`Q ${curr.x} ${curr.y} ${exit.x} ${exit.y}`);
      curStart = exit;
    }
    const last = pts[pts.length - 1];
    emitSegmentWithBridges(curStart, last);
    return commands.join(" ");
  }
  function labelAnchorForPolyline(pts) {
    if (pts.length < 2)
      return pts[0] ?? { x: 0, y: 0 };
    let bestLen = -1;
    let bestMid = {
      x: (pts[0].x + pts[1].x) / 2,
      y: (pts[0].y + pts[1].y) / 2
    };
    for (let i = 0;i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len > bestLen) {
        bestLen = len;
        bestMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      }
    }
    return bestMid;
  }
  function recomposeDiagramVertical(spec) {
    const ordered = [...spec.nodes].sort((a, b) => {
      const sa = a.stageIndex ?? Math.round(a.x / 60);
      const sb = b.stageIndex ?? Math.round(b.x / 60);
      if (sa !== sb)
        return sa - sb;
      if (a.y !== b.y)
        return a.y - b.y;
      return a.x - b.x;
    });
    const padX = 24;
    const padY = 20;
    const cardW = 312;
    const gapY = 44;
    let y = padY;
    const nodes = ordered.map((n) => {
      const h = Math.max(70, Math.min(n.h, 96));
      const placed = { ...n, x: padX, y, w: cardW, h };
      y += h + gapY;
      return placed;
    });
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const rowIndexById = new Map(nodes.map((n, idx) => [n.id, idx]));
    const nodeRight = padX + cardW;
    let bypassLaneIdx = 0;
    let maxBypassLabelHalf = 36;
    const edges = spec.edges.map((e) => {
      const fromNode = nodeMap.get(e.from);
      const toNode = nodeMap.get(e.to);
      const fromRow = rowIndexById.get(e.from);
      const toRow = rowIndexById.get(e.to);
      if (fromNode && toNode && fromRow !== undefined && toRow !== undefined) {
        if (toRow === fromRow + 1) {
          return {
            ...e,
            waypoints: undefined,
            fromSide: "bottom",
            toSide: "top"
          };
        }
        const laneX = nodeRight + 28 + bypassLaneIdx * 28;
        bypassLaneIdx += 1;
        if (e.label) {
          const half = Math.max(24, (e.label.length * 6.5 + 16) / 2);
          if (half > maxBypassLabelHalf)
            maxBypassLabelHalf = half;
        }
        const midY = Math.round((fromNode.y + fromNode.h / 2 + (toNode.y + toNode.h / 2)) / 2);
        return {
          ...e,
          fromSide: "right",
          toSide: "right",
          waypoints: [{ x: laneX, y: midY }]
        };
      }
      return { ...e, waypoints: undefined };
    });
    const rightmostLaneX = bypassLaneIdx > 0 ? nodeRight + 28 + (bypassLaneIdx - 1) * 28 : nodeRight;
    const totalWidth = bypassLaneIdx > 0 ? Math.max(cardW + padX * 2 + 24, Math.ceil(rightmostLaneX + maxBypassLabelHalf + 18)) : cardW + padX * 2 + 24;
    return {
      ...spec,
      width: totalWidth,
      height: Math.max(240, y + padY - gapY + 16),
      containers: [],
      nodes,
      edges
    };
  }
  function createInteractiveFigureStage(spec, callbacks) {
    const root = document.createElement("div");
    root.className = spec.chartKind ? `wb-figure-stage wb-chart-${spec.chartKind}` : "wb-figure-stage";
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
    let selectedTargetId = callbacks.selectedTargetId ?? null;
    let zoom = 1;
    let panX = 0;
    let panY = 0;
    let isVertical = false;
    let activeScenarioIndex = 0;
    let activeStepIndex = -1;
    let playTimer = null;
    let packetRaf = null;
    const scenarios = spec.scenarios ?? [];
    const getActiveSteps = () => {
      if (scenarios.length > 0) {
        return scenarios[activeScenarioIndex]?.steps ?? [];
      }
      return spec.steps ?? [];
    };
    const getActiveStepStrip = () => {
      if (scenarios.length > 0) {
        return scenarios[activeScenarioIndex]?.stepStrip ?? [];
      }
      return spec.stepStrip ?? [];
    };
    const hasAnySteps = scenarios.some((sc) => sc.steps.length > 0) || (spec.steps?.length ?? 0) > 0;
    const hasOpsConsole = scenarios.length > 0 || (spec.stepStrip?.length ?? 0) > 0;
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
    const mkBtn = (label, title, onClick) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wb-btn wb-btn-ghost";
      btn.textContent = label;
      btn.title = title;
      btn.setAttribute("aria-label", title);
      btn.addEventListener("click", onClick);
      return btn;
    };
    controls.appendChild(mkBtn("−", "Zoom out", () => {
      zoom = Math.max(0.5, Math.round((zoom - 0.15) * 100) / 100);
      applyViewportTransform();
    }));
    controls.appendChild(zoomReadout);
    controls.appendChild(mkBtn("+", "Zoom in", () => {
      zoom = Math.min(2.4, Math.round((zoom + 0.15) * 100) / 100);
      applyViewportTransform();
    }));
    controls.appendChild(mkBtn("Fit", "Reset zoom and pan", () => {
      zoom = 1;
      panX = 0;
      panY = 0;
      applyViewportTransform();
    }));
    toolbar.appendChild(titleWrap);
    toolbar.appendChild(controls);
    root.appendChild(toolbar);
    let opsConsoleEl = null;
    let tabButtons = [];
    let stepStripContainer = null;
    let stepStripCardEls = [];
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
            if (activeScenarioIndex === idx)
              return;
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
    const syncTabs = () => {
      tabButtons.forEach((btn, idx) => {
        const on = idx === activeScenarioIndex;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", String(on));
        btn.setAttribute("aria-pressed", String(on));
      });
    };
    const renderStepStrip = () => {
      if (!stepStripContainer)
        return;
      stepStripContainer.innerHTML = "";
      stepStripCardEls = [];
      const strip = getActiveStepStrip();
      stepStripContainer.hidden = strip.length === 0;
      if (strip.length === 0)
        return;
      const currentSteps = getActiveSteps();
      strip.forEach((item, idx) => {
        if (idx > 0) {
          const sep = document.createElement("span");
          sep.className = "wb-step-arrow";
          sep.setAttribute("aria-hidden", "true");
          sep.textContent = "→";
          stepStripContainer.appendChild(sep);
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
        stepStripContainer.appendChild(box);
      });
    };
    const canvasWrap = document.createElement("div");
    canvasWrap.className = "wb-figure-canvas";
    root.appendChild(canvasWrap);
    let currentSvg = null;
    let viewportGroup = null;
    let edgePathMap = new Map;
    let nodeElMap = new Map;
    let packetEl = null;
    let activeSpec = spec;
    const applyViewportTransform = () => {
      if (viewportGroup) {
        viewportGroup.setAttribute("transform", `translate(${panX} ${panY}) scale(${zoom})`);
      }
      zoomReadout.textContent = `${Math.round(zoom * 100)}%`;
    };
    const renderSvg = (narrow) => {
      isVertical = narrow;
      layoutBadge.textContent = narrow ? "Vertical" : "Wide";
      activeSpec = narrow ? recomposeDiagramVertical(spec) : spec;
      canvasWrap.innerHTML = "";
      edgePathMap = new Map;
      nodeElMap = new Map;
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
        "data-chart-kind": spec.chartKind
      });
      const defs = svgEl("defs");
      const addMarker = (id, cls) => {
        const m = svgEl("marker", {
          id,
          viewBox: "0 0 10 8",
          refX: 8.5,
          refY: 4,
          markerWidth: 7,
          markerHeight: 6,
          orient: "auto-start-reverse"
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
      const nodeLabelsToRefine = [];
      const containersLayer = svgEl("g", { class: "wb-layer-containers" });
      for (const c of activeSpec.containers ?? []) {
        const cg = svgEl("g", {
          class: "wb-container",
          "data-wb-target": c.targetId
        });
        cg.appendChild(svgEl("rect", {
          x: c.x,
          y: c.y,
          width: c.w,
          height: c.h,
          rx: c.level === 1 ? 3 : 2,
          class: `wb-container-rect wb-el-${c.level}${c.dashed === true ? " is-dashed" : ""}`
        }));
        const badgeReserve = c.badge ? Math.max(36, c.badge.length * 6.5 + 14) : 0;
        const maxContainerLabelW = Math.max(40, c.w - 28 - badgeReserve);
        const maxChars = Math.max(8, Math.floor(maxContainerLabelW / 7));
        const boundedLabel = c.label.length > maxChars ? `${c.label.slice(0, Math.max(4, maxChars - 1))}…` : c.label;
        const label = svgEl("text", {
          x: c.x + 14,
          y: c.y + 20,
          class: "wb-container-label"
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
            class: "wb-container-badge"
          });
          badge.textContent = c.badge;
          cg.appendChild(badge);
        }
        if (c.targetId) {
          cg.style.cursor = "pointer";
          cg.addEventListener("click", (ev) => {
            ev.stopPropagation();
            callbacks.onSelectTarget(c.targetId);
          });
        }
        containersLayer.appendChild(cg);
      }
      vp.appendChild(containersLayer);
      const nodeMap = new Map(activeSpec.nodes.map((n) => [n.id, n]));
      const polylines = computeAllEdgePolylines(activeSpec.edges, nodeMap);
      const verticalSegments = collectVerticalSegments(polylines);
      const edgesLayer = svgEl("g", { class: "wb-layer-edges" });
      const labelsLayer = svgEl("g", { class: "wb-layer-edge-labels" });
      const labelNodesToMeasure = [];
      const isLiveNodeStatus = (status) => {
        const s = (status ?? "").trim().toLowerCase();
        return s === "in-progress" || s === "in progress" || s === "active" || s === "wait" || s === "open";
      };
      const nodeStatusById = new Map(activeSpec.nodes.map((n) => [n.id, n.status]));
      const incidentEdgeIds = new Map;
      const placedLabels = [];
      const allEdgeSegments = [];
      polylines.forEach((pts, ei) => {
        for (let i = 0;i < pts.length - 1; i++) {
          const p1 = pts[i];
          const p2 = pts[i + 1];
          allEdgeSegments.push({ edgeIdx: ei, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
        }
      });
      const maxNodeRight = activeSpec.nodes.reduce((acc, n) => Math.max(acc, n.x + n.w), 0);
      const maxGeomRight = Math.max(maxNodeRight, ...allEdgeSegments.map((s) => Math.max(s.x1, s.x2)));
      let effectiveW = w;
      const labelCollides = (cx, cy, lw, lh, ownEdgeIdx, checkNodes) => {
        const lx1 = cx - lw / 2;
        const lx2 = cx + lw / 2;
        const ly1 = cy - lh / 2;
        const ly2 = cy + lh / 2;
        if (placedLabels.some((b) => Math.abs(cx - b.x) < (lw + b.w) / 2 + 4 && Math.abs(cy - b.y) < (lh + b.h) / 2 + 2)) {
          return true;
        }
        if (checkNodes && activeSpec.nodes.some((n) => lx1 < n.x + n.w + 3 && lx2 > n.x - 3 && ly1 < n.y + n.h + 3 && ly2 > n.y - 3)) {
          return true;
        }
        const pad = 4;
        for (const seg of allEdgeSegments) {
          if (seg.edgeIdx === ownEdgeIdx)
            continue;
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
        if (pts.length < 2)
          return;
        const d = buildFilletedOrthogonalPath(pts, idx, verticalSegments, FILLET_RADIUS);
        const strokeCls = edge.strokeClass ?? "wb-edge-data";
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
          "data-wb-target": edge.targetId
        });
        edgesLayer.appendChild(path);
        edgePathMap.set(edge.id, path);
        if (edge.label) {
          const baseAnchor = labelAnchorForPolyline(pts);
          const estW = Math.max(36, edge.label.length * 6.5 + 14);
          const estH = 22;
          const candidates = [];
          const pushCand = (cx, cy) => {
            candidates.push({
              x: Math.round(Math.max(estW / 2 + 6, cx) * 10) / 10,
              y: Math.round(Math.max(16, Math.min(h - 16, cy)) * 10) / 10
            });
          };
          pushCand(Math.min(w - estW / 2 - 6, baseAnchor.x), baseAnchor.y);
          for (let i = 0;i < pts.length - 1; i++) {
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            if (segLen < 24)
              continue;
            for (const t of [0.5, 0.3, 0.7, 0.2, 0.8, 0.12, 0.88]) {
              pushCand(p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t);
            }
          }
          for (let k = 1;k <= 14; k++) {
            const delta = Math.ceil(k / 2) * 26 * (k % 2 === 1 ? 1 : -1);
            pushCand(Math.min(w - estW / 2 - 6, baseAnchor.x), baseAnchor.y + delta);
          }
          const outerX = maxGeomRight + estW / 2 + 12;
          pushCand(outerX, baseAnchor.y);
          for (let k = 1;k <= 16; k++) {
            const delta = Math.ceil(k / 2) * 26 * (k % 2 === 1 ? 1 : -1);
            pushCand(outerX, baseAnchor.y + delta);
          }
          let chosen = candidates[0];
          let found = false;
          for (const cand of candidates) {
            if (!labelCollides(cand.x, cand.y, estW, estH, idx, true)) {
              chosen = cand;
              found = true;
              break;
            }
          }
          if (!found) {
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
            class: "wb-wire-label-bg"
          });
          const txt = svgEl("text", {
            x: anchor.x,
            y: anchor.y + 3.5,
            "text-anchor": "middle",
            class: "wb-wire-label"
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
      const nodesLayer = svgEl("g", { class: "wb-layer-nodes" });
      const wrapTitleTwoLines = (text, maxChars) => {
        const clean = text.trim();
        if (clean.length <= maxChars)
          return [clean];
        let splitAt = clean.lastIndexOf(" ", maxChars);
        if (splitAt < Math.floor(maxChars * 0.4)) {
          splitAt = maxChars;
        }
        const line1 = clean.slice(0, splitAt).trim();
        const line2 = clean.slice(splitAt).trim();
        return line2 ? [line1, line2] : [line1];
      };
      const nodeStatusSemanticClasses = (status) => {
        const s = (status ?? "").trim().toLowerCase();
        if (!s)
          return "";
        if (s === "in-progress" || s === "in progress" || s === "active" || s === "wait" || s === "open") {
          return "is-status-active is-status-wait";
        }
        if (s === "done" || s === "complete" || s === "passed" || s === "ready" || s === "locked" || s === "accepted" || s === "accept" || s === "resolved" || s === "fixed") {
          return "is-status-done is-status-ok";
        }
        if (s === "queued" || s === "planned") {
          return "is-status-queued";
        }
        if (s === "not run" || s === "not-run" || s === "skipped" || s === "deferred") {
          return "is-status-not-run";
        }
        if (s === "blocked" || s === "blocker" || s === "fail" || s === "failed" || s === "rejected" || s === "reject" || s === "stale-needs-rerun") {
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
        const isDashedNode = node.dashed === true || statusLower === "queued" || statusLower === "planned" || statusLower === "not run" || statusLower === "not-run";
        const g = svgEl("g", {
          class: `wb-diagram-node wb-node ${statusClass(node.status)}${semanticStatusCls ? ` ${semanticStatusCls}` : ""}${isStaleNode ? " is-stale" : ""}`,
          "data-node-id": node.id,
          "data-wb-target": node.targetId,
          "data-wb-stale": isStaleNode ? "true" : undefined,
          tabindex: node.targetId ? 0 : undefined,
          role: node.targetId ? "button" : undefined,
          "aria-label": node.targetId || isStaleNode ? `${node.label}${node.sublabel ? ` — ${node.sublabel}` : ""}` : undefined
        });
        const hasNodeStatus = Boolean(node.status && node.status.trim());
        const nodeIsLive = isLiveNodeStatus(node.status);
        g.appendChild(svgEl("rect", {
          x: node.x,
          y: node.y,
          width: node.w,
          height: node.h,
          rx: 2,
          class: `wb-node-rect wb-el-${level}${hasNodeStatus ? ` wb-status-${nodeTone}` : ""}${isDashedNode ? " is-dashed" : ""}${node.kind ? ` wb-node-${node.kind}` : ""}`
        }));
        if (nodeIsLive) {
          const px = node.x + node.w - 10;
          const py = node.y + 10;
          g.appendChild(svgEl("circle", {
            cx: px,
            cy: py,
            r: 3,
            class: "wb-live-pulse-ring is-status-active wb-status-wait",
            "aria-hidden": "true"
          }));
          g.appendChild(svgEl("circle", {
            cx: px,
            cy: py,
            r: 3,
            class: "wb-live-pulse-dot is-status-active wb-status-wait",
            "aria-hidden": "true"
          }));
        }
        let textStartX = node.x + 14;
        if (node.brandIcon || node.uiIcon) {
          const iconHref = node.brandIcon ? node.brandIcon.startsWith("#") ? node.brandIcon : `#brand-${node.brandIcon}` : node.uiIcon.startsWith("#") ? node.uiIcon : `#wb-ico-${node.uiIcon}`;
          const useEl = svgEl("use", {
            href: iconHref,
            x: node.x + 12,
            y: node.y + (node.h > 64 ? 14 : (node.h - 20) / 2),
            width: 20,
            height: 20,
            class: node.brandIcon ? "wb-brand-icon" : "wb-ui-icon"
          });
          g.appendChild(useEl);
          textStartX = node.x + 40;
        }
        const hasBar = typeof node.barRatio === "number";
        const hasSegments = Boolean(node.segments && node.segments.length > 0);
        const hasAgentLabel = Boolean(node.agentLabel && node.agentLabel.trim().length > 0);
        const hasChips = Boolean(node.chips && node.chips.length > 0 && node.h >= 68 && !hasBar && !hasSegments && !hasAgentLabel);
        const hasVisualMetric = hasBar || hasSegments;
        const issueChipsReserveW = node.issueChips && node.issueChips.length > 0 ? node.issueChips.reduce((acc, ic) => acc + Math.max(26, ic.id.length * 6.5 + 10) + 4, 4) : nodeIsLive ? 14 : 0;
        const maxLabelW = Math.max(40, node.x + node.w - textStartX - 12 - issueChipsReserveW);
        const allowWrap = node.h >= 84 && !hasVisualMetric && !hasAgentLabel;
        const approxCharsPerLine = Math.max(12, Math.floor(maxLabelW / 7.1));
        const titleLines = allowWrap ? wrapTitleTwoLines(node.label, approxCharsPerLine) : [node.label];
        const isTwoLine = titleLines.length > 1;
        const labelY = hasAgentLabel ? node.y + 24 : isTwoLine ? node.y + 22 : hasVisualMetric ? node.y + 20 : node.sublabel ? node.y + (hasChips && node.h < 84 ? 22 : 26) : node.y + node.h / 2 + 4;
        const labelEl = svgEl("text", {
          x: textStartX,
          y: labelY,
          class: "wb-node-label"
        });
        if (isTwoLine) {
          titleLines.forEach((lineText, lineIdx) => {
            const tspan = svgEl("tspan", {
              x: textStartX,
              dy: lineIdx === 0 ? 0 : 16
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
          const subY = hasAgentLabel ? node.y + 44 : isTwoLine ? node.y + 54 : hasVisualMetric ? node.y + 36 : node.y + (hasChips && node.h < 84 ? 38 : 44);
          const subEl = svgEl("text", {
            x: textStartX,
            y: subY,
            class: "wb-node-sublabel"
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
            g.appendChild(svgEl("use", {
              href: `#${rtIconId}`,
              x: textStartX,
              y: node.y + node.h - 24,
              width: 12,
              height: 12,
              class: "wb-runtime-ico wb-node-runtime-ico",
              "aria-hidden": "true"
            }));
            agentTextX = textStartX + 16;
            agentMaxW = Math.max(32, maxLabelW - 16);
          }
          const agentEl = svgEl("text", {
            x: agentTextX,
            y: node.y + node.h - 14,
            class: "wb-node-agent-label"
          });
          agentEl.textContent = node.agentLabel;
          g.appendChild(agentEl);
          nodeLabelsToRefine.push({ text: agentEl, maxW: agentMaxW, fullText: node.agentLabel });
        }
        if (hasBar && typeof node.barRatio === "number") {
          const clamped = Math.max(0, Math.min(1, node.barRatio));
          const barX = node.x + 12;
          const barY = node.y + node.h - 20;
          const labelReserve = node.barLabel ? Math.max(36, node.barLabel.length * 6.5 + 8) : 0;
          const trackW = Math.max(24, node.w - 24 - labelReserve);
          const barH = 8;
          const isNotRunBar = (node.status ?? "").toLowerCase() === "not run" || (node.status ?? "").toLowerCase() === "not-run";
          g.appendChild(svgEl("rect", {
            x: barX,
            y: barY,
            width: trackW,
            height: barH,
            rx: 1,
            class: `wb-svg-bar-track${isNotRunBar ? " is-neutral is-not-run" : ""}`
          }));
          if (clamped > 0) {
            g.appendChild(svgEl("rect", {
              x: barX,
              y: barY,
              width: Math.max(2, Math.round(trackW * clamped)),
              height: barH,
              rx: 1,
              class: `wb-svg-bar-fill ${statusClass(node.status)} is-${nodeTone}`,
              "data-bar-ratio": String(clamped)
            }));
          }
          if (node.barLabel) {
            const bl = svgEl("text", {
              x: node.x + node.w - 12,
              y: barY + 7.5,
              "text-anchor": "end",
              class: "wb-svg-bar-label"
            });
            bl.textContent = node.barLabel;
            g.appendChild(bl);
          }
        }
        if (hasSegments && node.segments) {
          const segX0 = node.x + 12;
          const segW = Math.max(40, node.w - 24);
          const segH = node.h >= 68 ? 16 : 12;
          const segY = node.y + node.h - segH - 10;
          const defaultShades = ["ink", "dark", "mid", "light", "pale"];
          const totalVal = node.segments.reduce((acc, s) => acc + Math.max(0, s.value), 0);
          g.appendChild(svgEl("rect", {
            x: segX0,
            y: segY,
            width: segW,
            height: segH,
            rx: 1,
            class: "wb-svg-seg-track"
          }));
          let curX = segX0;
          node.segments.forEach((seg, sIdx) => {
            const share = typeof seg.ratio === "number" ? Math.max(0, Math.min(1, seg.ratio)) : totalVal > 0 ? Math.max(0, seg.value) / totalVal : 0;
            const sw = sIdx === node.segments.length - 1 ? Math.max(0, segX0 + segW - curX) : Math.round(segW * share);
            if (sw <= 0)
              return;
            const shade = seg.shade ?? defaultShades[sIdx % defaultShades.length] ?? "mid";
            const segRect = svgEl("rect", {
              x: curX,
              y: segY,
              width: sw,
              height: segH,
              class: `wb-svg-seg wb-seg-${shade}`,
              "data-seg-label": seg.label,
              "data-seg-value": String(seg.value)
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
                class: `wb-svg-seg-text wb-seg-text-${shade}`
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
            if (chipX + cw > node.x + node.w - 8)
              break;
            g.appendChild(svgEl("rect", {
              x: chipX,
              y: chipY,
              width: cw,
              height: chipH,
              rx: 2,
              class: "wb-node-chip-bg"
            }));
            const ct = svgEl("text", {
              x: chipX + cw / 2,
              y: chipY + 14.5,
              "text-anchor": "middle",
              class: "wb-node-chip-text"
            });
            ct.textContent = chip;
            g.appendChild(ct);
            chipX += cw + 6;
          }
        }
        if (node.cutoverPin) {
          const pinX = node.x + node.w - 10;
          const pinTopY = node.y - 16;
          g.appendChild(svgEl("line", {
            x1: pinX,
            y1: pinTopY + 12,
            x2: pinX,
            y2: node.y + node.h,
            class: "wb-svg-cutover-line"
          }));
          const pinW = Math.max(26, node.cutoverPin.length * 6.5 + 10);
          g.appendChild(svgEl("rect", {
            x: pinX - pinW / 2,
            y: pinTopY - 4,
            width: pinW,
            height: 16,
            rx: 2,
            class: "wb-svg-cutover-pin-bg"
          }));
          const pinText = svgEl("text", {
            x: pinX,
            y: pinTopY + 7.5,
            "text-anchor": "middle",
            class: "wb-svg-cutover-pin-text"
          });
          pinText.textContent = node.cutoverPin;
          g.appendChild(pinText);
        }
        if (node.stepBalloon !== undefined && String(node.stepBalloon).trim() !== "") {
          const bg = svgEl("g", {
            class: "wb-step-balloon",
            "data-step-balloon": String(node.stepBalloon)
          });
          const bx = node.x + 4;
          const by = node.y + 4;
          bg.appendChild(svgEl("circle", {
            cx: bx,
            cy: by,
            r: 10,
            class: "wb-step-balloon-bg"
          }));
          const bt = svgEl("text", {
            x: bx,
            y: by + 3.5,
            "text-anchor": "middle",
            class: "wb-step-balloon-text"
          });
          bt.textContent = String(node.stepBalloon);
          bg.appendChild(bt);
          g.appendChild(bg);
        }
        if (node.issueChips && node.issueChips.length > 0) {
          let rightEdge = node.x + node.w - 8;
          const chipY = node.y + 7;
          for (let i = node.issueChips.length - 1;i >= 0; i--) {
            const ic = node.issueChips[i];
            const cw = Math.max(26, ic.id.length * 6.5 + 10);
            const cx = rightEdge - cw;
            const ig = svgEl("g", {
              class: `wb-svg-iss-chip${ic.severity ? ` ${statusClass(ic.severity)}` : ""}`,
              "data-issue-id": ic.id,
              "data-wb-target": ic.targetId,
              role: ic.targetId ? "button" : undefined,
              tabindex: ic.targetId ? 0 : undefined
            });
            ig.appendChild(svgEl("rect", {
              x: cx,
              y: chipY,
              width: cw,
              height: 18,
              rx: 2,
              class: "wb-svg-iss-chip-bg"
            }));
            const it = svgEl("text", {
              x: cx + cw / 2,
              y: chipY + 12.5,
              "text-anchor": "middle",
              class: "wb-svg-iss-chip-text"
            });
            it.textContent = ic.id;
            ig.appendChild(it);
            if (ic.targetId) {
              ig.style.cursor = "pointer";
              ig.addEventListener("click", (ev) => {
                ev.stopPropagation();
                callbacks.onSelectTarget(ic.targetId);
              });
              ig.addEventListener("keydown", (ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  ev.stopPropagation();
                  callbacks.onSelectTarget(ic.targetId);
                }
              });
            }
            g.appendChild(ig);
            rightEdge = cx - 4;
          }
        }
        const connectedIds = incidentEdgeIds.get(node.id) ?? [];
        const setHoverHighlight = (active) => {
          g.classList.toggle("is-hover-source", active);
          for (const eid of connectedIds) {
            const ep = edgePathMap.get(eid);
            if (ep)
              ep.classList.toggle("is-hover-connected", active);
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
            callbacks.onSelectTarget(node.targetId);
          });
          g.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              callbacks.onSelectTarget(node.targetId);
            }
          });
        }
        nodesLayer.appendChild(g);
        nodeElMap.set(node.id, g);
      }
      vp.appendChild(nodesLayer);
      vp.appendChild(labelsLayer);
      packetEl = svgEl("circle", {
        r: 5,
        cx: -50,
        cy: -50,
        class: "wb-packet-dot",
        opacity: 0
      });
      vp.appendChild(packetEl);
      currentSvg = svg;
      canvasWrap.appendChild(svg);
      applyViewportTransform();
      syncSelectedVisual();
      applyStepVisual();
      const refineTextMeasurements = () => {
        for (const item of labelNodesToMeasure) {
          if (typeof item.text.getComputedTextLength !== "function")
            continue;
          const measured = item.text.getComputedTextLength();
          if (measured > 0) {
            const padW = measured + 14;
            const clampedX = Math.max(6, Math.min(effectiveW - padW - 6, item.anchor.x - padW / 2));
            item.bg.setAttribute("x", String(clampedX));
            item.bg.setAttribute("width", String(padW));
            item.text.setAttribute("x", String(clampedX + padW / 2));
          }
        }
        for (const item of nodeLabelsToRefine) {
          if (typeof item.text.getComputedTextLength !== "function")
            continue;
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
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let panStartX = 0;
    let panStartY = 0;
    canvasWrap.addEventListener("pointerdown", (ev) => {
      if (ev.target?.closest("[data-wb-target]"))
        return;
      dragging = true;
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      panStartX = panX;
      panStartY = panY;
      canvasWrap.classList.add("is-panning");
    });
    const onPointerMove = (ev) => {
      if (!dragging)
        return;
      panX = panStartX + (ev.clientX - dragStartX);
      panY = panStartY + (ev.clientY - dragStartY);
      applyViewportTransform();
    };
    const onPointerUp = () => {
      if (!dragging)
        return;
      dragging = false;
      canvasWrap.classList.remove("is-panning");
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvasWrap.addEventListener("wheel", (ev) => {
      if (!ev.ctrlKey && !ev.metaKey)
        return;
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 0.1 : -0.1;
      zoom = Math.max(0.5, Math.min(2.4, Math.round((zoom + delta) * 100) / 100));
      applyViewportTransform();
    }, { passive: false });
    const syncSelectedVisual = () => {
      for (const g of nodeElMap.values()) {
        const tid = g.getAttribute("data-wb-target");
        g.classList.toggle("is-selected", Boolean(selectedTargetId && tid === selectedTargetId));
      }
    };
    let transportEl = null;
    let playBtn = null;
    let stepCounterEl = null;
    let stepTitleEl = null;
    let stepCaptionEl = null;
    const stopPacketAnimation = () => {
      if (packetRaf !== null) {
        cancelAnimationFrame(packetRaf);
        packetRaf = null;
      }
      if (packetEl) {
        packetEl.setAttribute("opacity", "0");
      }
    };
    const animatePacket = (edgeId) => {
      stopPacketAnimation();
      if (!packetEl || prefersReducedMotion())
        return;
      const path = edgePathMap.get(edgeId);
      if (!path || typeof path.getTotalLength !== "function")
        return;
      const total = path.getTotalLength();
      if (total <= 0)
        return;
      const start = performance.now();
      const duration = 950;
      const dot = packetEl;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -8 * t);
        const pt = path.getPointAtLength(eased * total);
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
    const applyStepVisual = () => {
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
        path.setAttribute("marker-end", `url(#${isActive ? `${markerBase}-active` : markerBase})`);
      }
      for (const item of stepStripCardEls) {
        const on = activeStepIndex >= 0 && item.stepIdx === activeStepIndex;
        item.el.classList.toggle("is-active", on);
        item.el.setAttribute("aria-pressed", String(on));
      }
      if (stepCounterEl && stepCaptionEl) {
        if (!step) {
          stepCounterEl.textContent = `– / ${currentSteps.length}`;
          if (stepTitleEl)
            stepTitleEl.textContent = "Step playback idle";
          stepCaptionEl.textContent = "Select a step, or click Play / Next to trace causal flow.";
        } else {
          stepCounterEl.textContent = `${activeStepIndex + 1} / ${currentSteps.length}`;
          if (stepTitleEl)
            stepTitleEl.textContent = step.title;
          stepCaptionEl.textContent = step.caption;
          const packetEdge = step.packetEdgeId ?? activeEdges[0];
          if (packetEdge) {
            animatePacket(packetEdge);
          }
        }
      }
    };
    const stopPlayback = () => {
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
    const stepTo = (idx) => {
      const currentSteps = getActiveSteps();
      if (currentSteps.length === 0)
        return;
      if (idx < 0) {
        activeStepIndex = -1;
      } else if (idx >= currentSteps.length) {
        activeStepIndex = 0;
      } else {
        activeStepIndex = idx;
      }
      applyStepVisual();
    };
    const togglePlayback = () => {
      const currentSteps = getActiveSteps();
      if (currentSteps.length === 0)
        return;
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
        if (len === 0)
          return;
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
    const legendItems = spec.legend ?? [];
    if (legendItems.length > 0) {
      const ul = document.createElement("ul");
      ul.className = "wb-lgd";
      for (const item of legendItems) {
        const li = document.createElement("li");
        li.className = "wb-lgd-item";
        const sw = document.createElement("span");
        sw.className = `wb-lgd-swatch wb-lgd-${item.kind ?? "data"}`;
        sw.setAttribute("aria-hidden", "true");
        if (item.swatch)
          sw.textContent = item.swatch;
        const lbl = document.createElement("span");
        lbl.className = "wb-lgd-label";
        lbl.textContent = item.label;
        li.append(sw, lbl);
        ul.appendChild(li);
      }
      root.appendChild(ul);
    }
    renderStepStrip();
    const narrowBreak = spec.narrowBreakPx ?? 720;
    const checkLayout = () => {
      const width = root.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 1024);
      const shouldBeVertical = width > 0 && width < narrowBreak;
      if (!currentSvg || shouldBeVertical !== isVertical) {
        zoom = 1;
        panX = 0;
        panY = 0;
        renderSvg(shouldBeVertical);
      }
    };
    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => checkLayout());
      resizeObserver.observe(root);
    }
    renderSvg(typeof window !== "undefined" ? window.innerWidth < narrowBreak : false);
    return {
      element: root,
      setSelectedTarget(targetId) {
        selectedTargetId = targetId;
        syncSelectedVisual();
      },
      destroy() {
        stopPlayback();
        stopPacketAnimation();
        resizeObserver?.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
      }
    };
  }
  function buildTaskDagSpec(graph) {
    const taskById = new Map(graph.tasks.map((t) => [t.taskId, t]));
    const depthMemo = new Map;
    const computeDepth = (taskId, visiting) => {
      const cached = depthMemo.get(taskId);
      if (cached !== undefined)
        return cached;
      if (visiting.has(taskId))
        return 0;
      const task = taskById.get(taskId);
      if (!task)
        return 0;
      visiting.add(taskId);
      let maxDepDepth = -1;
      for (const dep of task.dependsOn ?? []) {
        if (!taskById.has(dep) || dep === taskId)
          continue;
        const d = computeDepth(dep, visiting);
        if (d > maxDepDepth)
          maxDepDepth = d;
      }
      visiting.delete(taskId);
      const depth = maxDepDepth + 1;
      depthMemo.set(taskId, depth);
      return depth;
    };
    const waves = new Map;
    let maxWave = 0;
    for (const task of graph.tasks) {
      const wave = computeDepth(task.taskId, new Set);
      if (wave > maxWave)
        maxWave = wave;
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
    const taskStatusGlyph = (status) => {
      const s = status.trim().toLowerCase();
      if (s === "done" || s === "complete")
        return "✓";
      if (s === "in-progress" || s === "in progress")
        return "◐";
      if (s === "blocked" || s === "failed")
        return "×";
      return "○";
    };
    const containers = [];
    const nodes = [];
    let maxH = 180;
    const waveCount = graph.tasks.length > 0 ? maxWave + 1 : 1;
    for (let waveIdx = 0;waveIdx < waveCount; waveIdx++) {
      const waveTasks = waves.get(waveIdx) ?? [];
      const cx = padX + waveIdx * (nodeW + colGap);
      const colH = waveTasks.length > 0 ? padY * 2 + waveTasks.length * nodeH + Math.max(0, waveTasks.length - 1) * rowGap : 180;
      if (colH > maxH)
        maxH = colH;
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
          stageIndex: waveIdx
        });
      });
    }
    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    const waveOfTask = new Map;
    for (let wIdx = 0;wIdx < waveCount; wIdx++) {
      for (const t of waves.get(wIdx) ?? []) {
        waveOfTask.set(t.taskId, wIdx);
      }
    }
    const rawEdges = [];
    let topLaneCount = 0;
    let bottomLaneCount = 0;
    for (const task of graph.tasks) {
      for (const dep of task.dependsOn ?? []) {
        if (!taskById.has(dep) || dep === task.taskId)
          continue;
        const fn = nodeById.get(dep);
        const tn = nodeById.get(task.taskId);
        const wFrom = waveOfTask.get(dep) ?? 0;
        const wTo = waveOfTask.get(task.taskId) ?? 0;
        const rec = {
          id: `dag-${dep}-to-${task.taskId}`,
          from: dep,
          to: task.taskId,
          strokeClass: task.status === "blocked" ? "wb-edge-cmd" : "wb-edge-data"
        };
        if (fn && tn && wTo - wFrom > 1) {
          const y1 = fn.y + fn.h / 2;
          const y2 = tn.y + tn.h / 2;
          const spanMinY = Math.min(y1, y2) - 22;
          const spanMaxY = Math.max(y1, y2) + 22;
          const collidesIntermediate = nodes.some((cand) => {
            const cw = waveOfTask.get(cand.id) ?? -1;
            if (cw <= wFrom || cw >= wTo)
              return false;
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
    const edges = rawEdges.map((rec) => {
      if (!rec.bypass) {
        return {
          id: rec.id,
          from: rec.from,
          to: rec.to,
          fromSide: "right",
          toSide: "left",
          strokeClass: rec.strokeClass
        };
      }
      const fn = nodeById.get(rec.from);
      const tn = nodeById.get(rec.to);
      const laneIdx = rec.bypassLane ?? 0;
      const laneY = rec.bypass === "top" ? padY + topShift - 18 - laneIdx * lanePitch : bottomBaseY + laneIdx * lanePitch;
      const exitX = fn.x + fn.w + 20 + laneIdx % 3 * 12;
      const entryX = tn.x - 20 - laneIdx % 3 * 12;
      return {
        id: rec.id,
        from: rec.from,
        to: rec.to,
        fromSide: "right",
        toSide: "left",
        strokeClass: rec.strokeClass,
        waypoints: [
          { x: exitX, y: laneY },
          { x: entryX, y: laneY }
        ]
      };
    });
    const totalW = Math.max(560, padX * 2 + waveCount * nodeW + Math.max(0, waveCount - 1) * colGap);
    return {
      id: `dag-${graph.graphId}`,
      title: graph.title,
      width: totalW,
      height: maxH,
      containers,
      nodes,
      edges,
      narrowBreakPx: 680,
      targetId: graph.targetId
    };
  }

  // src/components.ts
  var SVG_NS2 = "http://www.w3.org/2000/svg";
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className)
      node.className = className;
    if (text !== undefined)
      node.textContent = text;
    return node;
  }
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function renderInlineCode(text) {
    const escaped = escapeHtml(text);
    return escaped.replace(/`([^`\n]+)`/g, '<code class="wb-inline-code">$1</code>');
  }
  function elRich(tag, className, text) {
    const node = el(tag, className);
    const safe = typeof text === "string" ? text : text == null ? "" : String(text);
    if (safe.includes("`")) {
      node.innerHTML = renderInlineCode(safe);
    } else {
      node.textContent = safe;
    }
    return node;
  }
  function renderIcon(name, kind = "ui", size = 16) {
    const svg = document.createElementNS(SVG_NS2, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", kind === "brand" ? "wb-icon wb-brand-icon" : "wb-icon wb-ui-icon");
    const use = document.createElementNS(SVG_NS2, "use");
    const href = name.startsWith("#") ? name : kind === "brand" ? `#brand-${name}` : `#wb-ico-${name}`;
    use.setAttribute("href", href);
    svg.appendChild(use);
    return svg;
  }
  function renderInlineBrandIcon(name, size = 16) {
    const svg = renderIcon(name, "brand", size);
    svg.setAttribute("class", "wb-icon wb-brand-icon wb-brand-icon-inline");
    return svg;
  }
  function formatSourceAnchor(path, line) {
    if (!path)
      return "";
    return line !== undefined ? `${path}:${line}` : path;
  }
  function statusGlyph(status) {
    const tone = statusToTone(status);
    const s = (status ?? "").toLowerCase();
    if (tone === "ok")
      return "✓";
    if (tone === "wait")
      return s === "open" ? "○" : "◐";
    if (tone === "stop")
      return s === "blocker" || s === "stale-needs-rerun" ? "◇" : "×";
    return "○";
  }
  function renderStatusBadge(label, statusForTone, extraBadgeClass = "") {
    const effective = statusForTone ?? label;
    const toneClass = statusClass(effective);
    const wrap = el("span", `wb-status-inline ${toneClass}`);
    const glyph = el("span", `wb-glyph ${toneClass}`, statusGlyph(effective));
    glyph.setAttribute("aria-hidden", "true");
    const badge = el("span", `wb-badge ${toneClass}${extraBadgeClass ? ` ${extraBadgeClass}` : ""}`, label);
    wrap.append(glyph, badge);
    return wrap;
  }
  function severityToLevel(severity) {
    const s = (severity ?? "").toLowerCase();
    if (s === "high" || s === "blocker" || s === "critical")
      return 3;
    if (s === "medium" || s === "med" || s === "moderate")
      return 2;
    return 1;
  }
  function renderSeverityBars(level) {
    const bars = el("span", "wb-sev-bars");
    bars.setAttribute("data-level", String(level));
    bars.setAttribute("aria-hidden", "true");
    for (let i = 1;i <= 3; i++) {
      bars.appendChild(el("span", `wb-sev-bar${i <= level ? " is-on" : ""}`));
    }
    return bars;
  }
  function renderSeverityMeter(severity, showLabel = true) {
    const level = severityToLevel(severity);
    const wrap = el("span", "wb-sev-cell");
    wrap.setAttribute("data-severity", severity.toLowerCase());
    wrap.appendChild(renderSeverityBars(level));
    if (showLabel) {
      wrap.appendChild(el("span", "wb-sev-label", severity));
    }
    return wrap;
  }
  function createStageFilterBus(pageKind) {
    const ledgers = [];
    const summaryListeners = new Set;
    const findTarget = (target) => {
      if (target?.targetLedgerId) {
        const exact = ledgers.find((l) => l.ledgerId === target.targetLedgerId || l.sectionId === target.targetLedgerId);
        if (exact)
          return exact;
      }
      if (target?.targetVariant) {
        const byVar = ledgers.find((l) => l.variant === target.targetVariant);
        if (byVar)
          return byVar;
      }
      if (pageKind === "issues") {
        const primary = ledgers.find((l) => l.variant === "issues" || l.variant === "risks");
        if (primary)
          return primary;
      } else if (pageKind === "verification" || pageKind === "results") {
        const primary = ledgers.find((l) => l.variant === "verification");
        if (primary)
          return primary;
      } else if (pageKind === "discussion") {
        const primary = ledgers.find((l) => l.variant === "decisions");
        if (primary)
          return primary;
      }
      return ledgers[0];
    };
    return {
      registerLedger(entry) {
        const idx = ledgers.findIndex((l) => l.ledgerId === entry.ledgerId);
        if (idx >= 0)
          ledgers[idx] = entry;
        else
          ledgers.push(entry);
      },
      notifyLedgerFilters(ledgerId, activeFilters) {
        for (const fn of summaryListeners) {
          fn(ledgerId, activeFilters);
        }
      },
      resolveTargetLedgerId(target) {
        return findTarget(target)?.ledgerId;
      },
      toggleSummaryFilter(key, value, target) {
        const resolved = findTarget(target);
        if (!resolved)
          return;
        resolved.applyFilter(key, value);
      },
      getTargetFilters(target) {
        const resolved = findTarget(target);
        return resolved ? resolved.getFilters() : new Map;
      },
      subscribeSummary(fn) {
        summaryListeners.add(fn);
        return () => {
          summaryListeners.delete(fn);
        };
      }
    };
  }
  function renderProvenanceStamp(info, fallbackLabel) {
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
    wrap.title = verified ? "Launcher-verified provenance" : info.note ?? unverifiedTooltip;
    const parts = [];
    if (info.label)
      parts.push(info.label);
    if (info.runtime)
      parts.push(info.runtime);
    if (info.model)
      parts.push(info.model);
    if (info.effort)
      parts.push(`effort:${info.effort}`);
    if (info.rev)
      parts.push(info.rev);
    if (info.commit)
      parts.push(`@${info.commit.slice(0, 8)}`);
    if (info.date)
      parts.push(info.date);
    const summaryText = parts.length > 0 ? parts.join(" · ") : fallbackLabel ?? (verified ? "verified" : "unverified");
    wrap.appendChild(el("span", "wb-provenance-dot"));
    const rtIco = createRuntimeIcon(info.runtime, 14, info.model ?? info.label);
    if (rtIco) {
      wrap.appendChild(rtIco);
    }
    wrap.appendChild(el("span", verified ? "wb-provenance-text" : "wb-provenance-text wb-provenance-muted", summaryText));
    if (!verified && summaryText !== "unverified" && !summaryText.toLowerCase().includes("unverified")) {
      wrap.appendChild(el("span", "wb-provenance-muted", "· unverified"));
    }
    return wrap;
  }
  var KEYWORDS_BY_LANG = {
    typescript: new Set([
      "import",
      "export",
      "from",
      "type",
      "interface",
      "const",
      "let",
      "var",
      "function",
      "return",
      "if",
      "else",
      "for",
      "of",
      "in",
      "while",
      "switch",
      "case",
      "break",
      "default",
      "class",
      "extends",
      "implements",
      "new",
      "async",
      "await",
      "try",
      "catch",
      "throw",
      "readonly",
      "public",
      "private",
      "protected",
      "true",
      "false",
      "null",
      "undefined",
      "as",
      "typeof",
      "keyof"
    ]),
    python: new Set([
      "import",
      "from",
      "def",
      "class",
      "return",
      "if",
      "elif",
      "else",
      "for",
      "in",
      "while",
      "with",
      "as",
      "try",
      "except",
      "finally",
      "raise",
      "yield",
      "pass",
      "break",
      "continue",
      "and",
      "or",
      "not",
      "is",
      "None",
      "True",
      "False",
      "async",
      "await",
      "lambda",
      "assert"
    ]),
    json: new Set(["true", "false", "null"]),
    css: new Set(["@media", "@import", "@font-face", "@layer", "@keyframes", "from", "to", "important"]),
    html: new Set(["DOCTYPE", "html"]),
    sql: new Set([
      "SELECT",
      "FROM",
      "WHERE",
      "JOIN",
      "LEFT",
      "RIGHT",
      "INNER",
      "ON",
      "GROUP",
      "BY",
      "ORDER",
      "LIMIT",
      "AS",
      "WITH",
      "AND",
      "OR",
      "NOT",
      "IN",
      "IS",
      "NULL",
      "CASE",
      "WHEN",
      "THEN",
      "ELSE",
      "END",
      "COUNT",
      "SUM",
      "AVG",
      "CREATE",
      "TABLE"
    ]),
    markdown: new Set([])
  };
  function tokenizeLine(line, lang) {
    if (lang === "markdown") {
      if (/^\s*#{1,6}\s/.test(line))
        return [{ cls: "wb-tok-kw", text: line }];
      if (/^\s*[-*+]\s/.test(line))
        return [{ cls: "wb-tok-prop", text: line }];
      return [{ text: line }];
    }
    const tokens = [];
    const keywords = KEYWORDS_BY_LANG[lang];
    const pattern = lang === "python" ? /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gm : lang === "sql" ? /(--.*$)|('(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gm : lang === "html" ? /(<!--[\s\S]*?-->)|(<\/?[A-Za-z][A-Za-z0-9-]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b[A-Za-z_:][A-Za-z0-9_:-]*(?==))/gm : /(\/\/.*$|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?(?:px|rem|em|%|ms|s)?\b)|(@[a-z-]+|--[a-zA-Z0-9-]+|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/gm;
    let lastIdx = 0;
    let match;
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
  function renderCodePane(code, language, options) {
    const pane = el("div", "wb-code-pane");
    if (options?.title || options?.sourcePath) {
      const header = el("div", "wb-code-header");
      header.appendChild(el("span", "wb-code-title", options.title ?? formatSourceAnchor(options.sourcePath, options.sourceLine)));
      header.appendChild(el("span", "wb-badge wb-status-neutral", language));
      pane.appendChild(header);
    }
    const pre = el("pre", "wb-code-pre");
    const codeEl = el("code", `wb-code-body lang-${language}`);
    const lines = code.replace(/\r\n/g, `
`).split(`
`);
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
  var VERIFICATION_SUMMARY_RE = /\b(verif(?:ication|ied|y)?|checks?|tests?|testing|tiers?|reviews?|verdicts?|passed|pass\s+rate|qa|audit)\b/i;
  function isRevisionVerificationStale(revision) {
    const revCommit = revision.commit?.trim() ?? "";
    if (!revCommit)
      return true;
    for (const page of revision.pages) {
      for (const section of page.sections) {
        if (section.kind === "ledger" && section.ledger.variant === "verification") {
          const ledger = section.ledger;
          const ledgerCommit = ledger.subjectCommit?.trim() ?? "";
          if (ledger.stale === true || ledgerCommit && ledgerCommit !== revCommit) {
            return true;
          }
          for (const row of ledger.rows) {
            const rowCommit = row.commit?.trim() ?? "";
            if (row.stale === true || row.status === "stale-needs-rerun" || rowCommit && rowCommit !== revCommit) {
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
            if (verdict.stale === true || verdict.verdict === "stale-needs-rerun" || vCommit && vCommit !== revCommit) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }
  function referencesVerificationData(revision, fields) {
    if (fields.verificationRelated === true)
      return true;
    const verificationPageIds = new Set(revision.pages.filter((p) => p.kind === "verification").map((p) => p.pageId));
    if (fields.pageId && (fields.pageId === "verification" || verificationPageIds.has(fields.pageId))) {
      return true;
    }
    if (fields.targetId) {
      const t = revision.targets[fields.targetId];
      if (t && (t.pageId === "verification" || verificationPageIds.has(t.pageId) || t.kind === "check" || t.kind === "verdict")) {
        return true;
      }
    }
    const text = [
      fields.id,
      fields.label,
      fields.value !== undefined ? String(fields.value) : undefined,
      fields.note,
      fields.summary
    ].filter((s) => Boolean(s)).join(" ");
    return VERIFICATION_SUMMARY_RE.test(text);
  }
  var PASSING_CLAIM_RE = /\b(passed|pass|passing|accept|accepted|verified|ok|green|clean)\b|✓/i;
  function stripPassingClaims(text) {
    return text.replace(/✓/g, "").replace(/\b(passed|pass|passing|accept|accepted|verified|ok|green|clean)\b/gi, "").replace(/\s{2,}/g, " ").replace(/[\s·:—-]+$/g, "").replace(/^[\s·:—-]+/g, "").trim();
  }
  function sanitizeDiagramForStaleVerification(diagram, page, revision) {
    if (!isRevisionVerificationStale(revision))
      return diagram;
    const isVerificationFigure = page.kind === "verification" || page.kind === "results" && (diagram.chartKind === "pipeline" || referencesVerificationData(revision, {
      id: diagram.id,
      label: diagram.title,
      targetId: diagram.targetId
    })) || referencesVerificationData(revision, {
      id: diagram.id,
      label: diagram.title,
      targetId: diagram.targetId
    });
    if (!isVerificationFigure)
      return diagram;
    const sanitizeStep = (step) => PASSING_CLAIM_RE.test(`${step.title} ${step.caption}`) ? {
      ...step,
      title: stripPassingClaims(step.title) || "stale-needs-rerun",
      caption: "stale-needs-rerun — verification receipts do not match active commit; rerun required."
    } : step;
    const nodes = diagram.nodes.map((node) => {
      const statusLower = (node.status ?? "").toLowerCase();
      const combinedText = `${node.label} ${node.sublabel ?? ""}`;
      const claimsPassing = statusToTone(node.status) === "ok" || PASSING_CLAIM_RE.test(combinedText);
      const hasZeroNotRun = /\b0\s+not[- ]?run\b/i.test(combinedText);
      const isNotRun = !claimsPassing && !hasZeroNotRun && (statusLower === "not run" || statusLower === "not-run" || /\bnot[- ]?run\b/i.test(node.sublabel ?? ""));
      if (isNotRun)
        return node;
      if (!claimsPassing && typeof node.barRatio !== "number") {
        return node;
      }
      const cleanedLabel = PASSING_CLAIM_RE.test(node.label) ? stripPassingClaims(node.label) || "stale-needs-rerun" : node.label;
      const sanitizedChips = node.chips ? node.chips.map((c) => statusToTone(c) === "ok" || PASSING_CLAIM_RE.test(c) ? "stale-needs-rerun" : c) : undefined;
      return {
        ...node,
        label: cleanedLabel,
        sublabel: "stale — rerun required",
        status: "stale-needs-rerun",
        barRatio: typeof node.barRatio === "number" ? 0 : undefined,
        barLabel: typeof node.barRatio === "number" || node.barLabel ? "stale" : undefined,
        chips: sanitizedChips
      };
    });
    const baseTitle = stripPassingClaims(diagram.title) || diagram.title;
    const staleTitle = baseTitle.toLowerCase().includes("stale-needs-rerun") ? baseTitle : `${baseTitle} — stale-needs-rerun`;
    return {
      ...diagram,
      title: staleTitle,
      nodes,
      steps: diagram.steps ? diagram.steps.map(sanitizeStep) : undefined,
      scenarios: diagram.scenarios ? diagram.scenarios.map((sc) => ({
        ...sc,
        steps: sc.steps.map(sanitizeStep)
      })) : undefined
    };
  }
  function renderSummaryStrip(clusters, revision, store, filterBus) {
    const strip = el("div", "wb-strip");
    strip.setAttribute("role", "region");
    strip.setAttribute("aria-label", "Summary Strip");
    const verificationStale = isRevisionVerificationStale(revision);
    const filterButtons = [];
    for (const cluster of clusters) {
      const clusterStale = verificationStale && referencesVerificationData(revision, {
        id: cluster.id,
        label: cluster.label,
        value: cluster.value,
        summary: cluster.sublabel,
        pageId: cluster.pageId,
        targetId: cluster.targetId,
        verificationRelated: cluster.verificationRelated
      });
      const clusterEl = el("div", `wb-strip-cluster${clusterStale ? " wb-status-stop is-stale" : ""}`);
      if (cluster.id)
        clusterEl.setAttribute("data-cluster-id", cluster.id);
      if (clusterStale)
        clusterEl.setAttribute("data-wb-stale", "true");
      if (cluster.items && cluster.items.length > 0) {
        clusterEl.appendChild(el("div", "wb-strip-k", cluster.label));
        const itemsRow = el("div", "wb-strip-items");
        for (const item of cluster.items) {
          const itemStale = clusterStale || verificationStale && referencesVerificationData(revision, {
            label: `${cluster.label} ${item.label}`,
            value: item.value,
            note: item.note,
            pageId: item.pageId,
            targetId: item.targetId,
            verificationRelated: item.verificationRelated
          });
          const isInteractive = Boolean(item.filterKey && item.filterValue && filterBus || item.targetId || item.pageId);
          const itemEl = isInteractive ? el("button", `wb-strip-item is-clickable${itemStale ? " wb-status-stop is-stale" : ""}`) : el("div", `wb-strip-item${itemStale ? " wb-status-stop is-stale" : ""}`);
          if (isInteractive) {
            itemEl.type = "button";
          }
          if (item.targetId)
            itemEl.setAttribute("data-wb-target", item.targetId);
          if (itemStale)
            itemEl.setAttribute("data-wb-stale", "true");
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
            const btn = itemEl;
            const filterTarget = {
              targetLedgerId: item.targetLedgerId ?? cluster.targetLedgerId,
              targetVariant: item.targetVariant ?? cluster.targetVariant
            };
            if (item.filterKey && item.filterValue && filterBus) {
              btn.setAttribute("data-filter-key", item.filterKey);
              btn.setAttribute("data-filter-value", item.filterValue);
              btn.setAttribute("aria-pressed", "false");
              filterButtons.push({
                btn,
                key: item.filterKey,
                value: item.filterValue,
                target: filterTarget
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
        const isInteractive = Boolean(cluster.filterKey && cluster.filterValue && filterBus || cluster.targetId || cluster.pageId);
        const bodyEl = isInteractive ? el("button", `wb-strip-single is-clickable${clusterStale ? " wb-status-stop is-stale" : ""}`) : el("div", `wb-strip-single${clusterStale ? " wb-status-stop is-stale" : ""}`);
        if (isInteractive)
          bodyEl.type = "button";
        if (cluster.targetId)
          bodyEl.setAttribute("data-wb-target", cluster.targetId);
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
          valRow.appendChild(el("span", "wb-strip-val wb-tabular", cluster.value !== undefined ? String(cluster.value) : "—"));
        }
        bodyEl.appendChild(valRow);
        if (clusterStale) {
          bodyEl.appendChild(el("span", "wb-strip-note", "Stale · commit mismatch — rerun required"));
        } else if (cluster.sublabel) {
          bodyEl.appendChild(el("span", "wb-strip-note", cluster.sublabel));
        }
        if (isInteractive) {
          const btn = bodyEl;
          const filterTarget = {
            targetLedgerId: cluster.targetLedgerId,
            targetVariant: cluster.targetVariant
          };
          if (cluster.filterKey && cluster.filterValue && filterBus) {
            btn.setAttribute("data-filter-key", cluster.filterKey);
            btn.setAttribute("data-filter-value", cluster.filterValue);
            btn.setAttribute("aria-pressed", "false");
            filterButtons.push({
              btn,
              key: cluster.filterKey,
              value: cluster.filterValue,
              target: filterTarget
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
      const syncFilterBtns = (changedLedgerId, activeFilters) => {
        for (const fb of filterButtons) {
          const resolvedId = filterBus.resolveTargetLedgerId(fb.target);
          if (changedLedgerId && resolvedId && resolvedId !== changedLedgerId)
            continue;
          const filters = changedLedgerId && resolvedId === changedLedgerId && activeFilters ? activeFilters : filterBus.getTargetFilters(fb.target);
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
  function readinessGlyph(readiness) {
    if (readiness === "ready")
      return { glyph: "●", cls: "is-ready", title: "Ready" };
    if (readiness === "planned")
      return { glyph: "◌", cls: "is-planned", title: "Planned / Not run" };
    return { glyph: "◑", cls: "is-draft", title: "Draft" };
  }
  function renderIssueTabChip(chip, store) {
    const btn = el("button", `wb-iss-chip${chip.severity ? ` ${statusClass(chip.severity)}` : ""}`, chip.id);
    btn.type = "button";
    btn.setAttribute("data-issue-id", chip.id);
    if (chip.targetId)
      btn.setAttribute("data-wb-target", chip.targetId);
    btn.title = chip.title ? `${chip.id} — ${chip.title}` : `Inspect ${chip.id}`;
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (chip.targetId) {
        store.selectTarget(chip.targetId);
      } else if (chip.pageId) {
        store.navigatePage(chip.pageId);
      } else {
        const issuesPage = store.getActiveRevision().pages.find((p) => p.kind === "issues");
        if (issuesPage)
          store.navigatePage(issuesPage.pageId);
      }
    });
    return btn;
  }
  function renderSheetIndex(indexSpec, fallbackGroups, revision, store) {
    const rawGroups = indexSpec?.groups ?? fallbackGroups;
    const groups = rawGroups && rawGroups.length > 0 ? rawGroups : (() => {
      const designEntries = revision.pages.filter((p) => p.kind === "design").map((p, i) => ({
        pageId: p.pageId,
        pageCode: p.pageCode ?? `D${i + 1}`,
        title: p.title,
        readiness: p.status?.toLowerCase() === "ready" ? "ready" : "draft",
        sections: p.sections.map((s, si) => ({
          sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
          title: s.title,
          sectionId: s.id,
          targetId: s.targetId
        }))
      }));
      const discussionEntries = revision.pages.filter((p) => p.kind === "discussion").map((p) => ({
        pageId: p.pageId,
        pageCode: p.pageCode ?? "C",
        title: p.title,
        readiness: p.status?.toLowerCase() === "ready" ? "ready" : "draft",
        sections: p.sections.map((s, si) => ({
          sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
          title: s.title,
          sectionId: s.id,
          targetId: s.targetId
        }))
      }));
      const deliveryEntries = revision.pages.filter((p) => p.kind === "plan" || p.kind === "results" || p.kind === "verification").map((p) => ({
        pageId: p.pageId,
        pageCode: p.pageCode ?? (p.kind === "plan" ? "P" : p.kind === "results" ? "R" : "V"),
        title: p.title,
        readiness: p.status?.toLowerCase() === "ready" ? "ready" : "draft",
        sections: p.sections.map((s, si) => ({
          sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
          title: s.title,
          sectionId: s.id,
          targetId: s.targetId
        }))
      }));
      const issueEntries = revision.pages.filter((p) => p.kind === "issues").map((p) => ({
        pageId: p.pageId,
        pageCode: p.pageCode ?? "I",
        title: p.title,
        readiness: p.status?.toLowerCase() === "ready" ? "ready" : "draft",
        sections: p.sections.map((s, si) => ({
          sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
          title: s.title,
          sectionId: s.id,
          targetId: s.targetId
        }))
      }));
      const topicEntries = revision.pages.filter((p) => p.kind === "topic").map((p, idx) => ({
        pageId: p.pageId,
        pageCode: p.pageCode ?? `T${idx + 1}`,
        title: p.title,
        readiness: p.status?.toLowerCase() === "ready" ? "ready" : "draft",
        sections: p.sections.map((s, si) => ({
          sheetNo: s.sheetNo ?? String(si + 1).padStart(2, "0"),
          title: s.title,
          sectionId: s.id,
          targetId: s.targetId
        }))
      }));
      const derived = [];
      if (topicEntries.length > 0)
        derived.push({ label: "TOPICS", entries: topicEntries });
      if (designEntries.length > 0)
        derived.push({ label: "DESIGN", entries: designEntries });
      if (discussionEntries.length > 0)
        derived.push({ label: "DISCUSSION", entries: discussionEntries });
      if (deliveryEntries.length > 0)
        derived.push({ label: "DELIVERY", entries: deliveryEntries });
      if (issueEntries.length > 0)
        derived.push({ label: "ISSUES", entries: issueEntries });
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
        const isVerificationEntry = entryPage?.kind === "results" || entryPage?.kind === "verification" || entry.pageId === "results" || entry.pageId === "verification";
        const entryStale = verificationStale && isVerificationEntry;
        const card = el("div", `wb-index-entry${entryStale ? " wb-status-stop is-stale" : ""}`);
        card.setAttribute("data-index-page", entry.pageId);
        if (entryStale)
          card.setAttribute("data-wb-stale", "true");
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
          const staleSummary = el("p", "wb-index-summary wb-status-stop", "stale-needs-rerun — verification commit mismatch (rerun required)");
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
  function renderOverviewSummary(revision, store, options) {
    const wrap = el("div", "wb-overview-grid");
    const summary = revision.summary;
    const verificationStale = isRevisionVerificationStale(revision);
    const referencesVerification = (fields) => referencesVerificationData(revision, fields);
    if (summary.highlights && summary.highlights.length > 0) {
      const strip = el("div", "wb-metrics-strip");
      for (const h of summary.highlights) {
        const staleCard = verificationStale && referencesVerification(h);
        const toneClass = statusClass(staleCard ? "stale-needs-rerun" : h.tone);
        const item = el("button", `wb-metric-card ${toneClass}`);
        item.type = "button";
        if (h.targetId)
          item.setAttribute("data-wb-target", h.targetId);
        if (staleCard)
          item.setAttribute("data-wb-stale", "true");
        item.appendChild(el("span", "wb-metric-label", h.label));
        item.appendChild(el("span", "wb-metric-value wb-tabular", staleCard ? "stale-needs-rerun" : h.value));
        if (staleCard) {
          item.appendChild(el("span", "wb-metric-note", "Stale · commit mismatch — rerun required"));
        } else if (h.note) {
          item.appendChild(el("span", "wb-metric-note", h.note));
        }
        item.addEventListener("click", () => {
          if (h.targetId)
            store.selectTarget(h.targetId);
          else if (h.pageId)
            store.navigatePage(h.pageId);
        });
        strip.appendChild(item);
      }
      wrap.appendChild(strip);
    }
    if (summary.delta && summary.delta.length > 0) {
      const deltaCard = el("div", "wb-delta-block");
      const deltaTitle = summary.deltaSinceRev ? `Changes since ${summary.deltaSinceRev}` : "Recent changes";
      const hasOtherSummaryBlocks = Boolean(summary.highlights && summary.highlights.length > 0 || summary.readiness && summary.readiness.length > 0);
      const normSecTitle = (options?.sectionTitle ?? "").trim().toLowerCase();
      const suppressDeltaTitle = Boolean(options?.hideDeltaTitle) || normSecTitle.length > 0 && (!hasOtherSummaryBlocks || normSecTitle === deltaTitle.toLowerCase() || normSecTitle.startsWith("changes since ") || normSecTitle === "recent changes");
      const dh = el("div", "wb-card-header");
      if (!suppressDeltaTitle) {
        dh.appendChild(el("h3", "wb-card-title", deltaTitle));
      }
      dh.appendChild(el("span", "wb-badge wb-status-neutral wb-tabular", `${summary.delta.length} changes`));
      deltaCard.appendChild(dh);
      const list = el("ul", "wb-delta-list");
      for (const item of summary.delta) {
        const li = el("li", "wb-delta-item");
        if (item.targetId)
          li.setAttribute("data-wb-target", item.targetId);
        const badge = renderStatusBadge(item.kind ?? "changed", item.kind ?? "neutral");
        const body = el("div", "wb-delta-body");
        body.appendChild(elRich("strong", "wb-delta-title", item.title));
        body.appendChild(elRich("span", "wb-delta-detail", item.detail));
        li.append(badge, body);
        if (item.targetId || item.pageId) {
          const jump = el("button", "wb-btn wb-btn-ghost", "Inspect");
          jump.type = "button";
          jump.addEventListener("click", () => {
            if (item.targetId)
              store.selectTarget(item.targetId);
            else if (item.pageId)
              store.navigatePage(item.pageId);
          });
          li.appendChild(jump);
        }
        list.appendChild(li);
      }
      deltaCard.appendChild(list);
      wrap.appendChild(deltaCard);
    }
    if (summary.readiness && summary.readiness.length > 0) {
      const readyCard = el("div", "wb-readiness-block");
      const rh = el("div", "wb-card-header");
      rh.appendChild(el("h3", "wb-card-title", "Product Readiness"));
      readyCard.appendChild(rh);
      const grid = el("div", "wb-readiness-grid");
      for (const r of summary.readiness) {
        const pct = r.totalCount > 0 ? Math.round(r.readyCount / r.totalCount * 100) : 0;
        const staleReadiness = verificationStale && referencesVerification(r);
        const effectiveStatus = staleReadiness ? "stale-needs-rerun" : r.status;
        const tile = el("div", `wb-readiness-item ${statusClass(effectiveStatus)}`);
        if (r.targetId)
          tile.setAttribute("data-wb-target", r.targetId);
        if (staleReadiness)
          tile.setAttribute("data-wb-stale", "true");
        const top = el("div", "wb-readiness-top");
        top.appendChild(el("span", "wb-readiness-label", r.label));
        top.appendChild(renderStatusBadge(staleReadiness ? "stale-needs-rerun" : `${r.readyCount}/${r.totalCount} (${pct}%)`, effectiveStatus, "wb-tabular"));
        const bar = el("div", "wb-progress-track");
        const fill = el("div", `wb-progress-fill ${statusClass(effectiveStatus)}`);
        fill.style.width = `${pct}%`;
        bar.appendChild(fill);
        tile.append(top, bar);
        if (staleReadiness) {
          tile.appendChild(el("p", "wb-readiness-summary", "Stale · commit mismatch — rerun required"));
        } else if (r.summary) {
          tile.appendChild(elRich("p", "wb-readiness-summary", r.summary));
        }
        if (r.pageId || r.targetId) {
          tile.style.cursor = "pointer";
          tile.addEventListener("click", () => {
            if (r.targetId)
              store.selectTarget(r.targetId);
            else if (r.pageId)
              store.navigatePage(r.pageId);
          });
        }
        grid.appendChild(tile);
      }
      readyCard.appendChild(grid);
      wrap.appendChild(readyCard);
    }
    const openGates = [];
    const blockers = [];
    for (const page of revision.pages) {
      for (const section of page.sections) {
        if (section.kind === "decision-gate" && section.gate.disposition === "open") {
          openGates.push({ pageId: page.pageId, gate: section.gate });
        }
        if (section.kind === "ledger" && (section.ledger.variant === "issues" || section.ledger.variant === "risks")) {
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
  function renderDecisionGateCard(gate, store, options) {
    const card = el("div", "wb-view wb-decision-card");
    card.setAttribute("data-wb-target", gate.targetId);
    const optIdOf = (opt) => opt.optionId || opt.id || "";
    const isLocked = gate.disposition === "locked" || gate.disposition === "accepted";
    const isOverturned = gate.disposition === "overturned";
    const bannerStateClass = isLocked ? "is-locked" : isOverturned ? "is-overturned" : "is-open";
    const questionText = gate.question ?? gate.prompt;
    const chosenOption = gate.selectedOptionId ? gate.options.find((o) => optIdOf(o) === gate.selectedOptionId) : undefined;
    const hasRationale = typeof gate.rationale === "string" && gate.rationale.trim().length > 0;
    const hasDecisionSource = typeof gate.decisionSource === "string" && gate.decisionSource.trim().length > 0;
    const missingLockedFields = [];
    if (isLocked) {
      if (!chosenOption)
        missingLockedFields.push("selectedOptionId");
      if (!hasRationale)
        missingLockedFields.push("rationale");
      if (!hasDecisionSource)
        missingLockedFields.push("decisionSource");
    }
    const isIncompleteLocked = isLocked && missingLockedFields.length > 0;
    const effectiveBannerStateClass = isIncompleteLocked ? "is-incomplete wb-status-wait" : bannerStateClass;
    const banner = el("div", `wb-decision-outcome-banner ${effectiveBannerStateClass}`);
    if (isIncompleteLocked)
      banner.setAttribute("data-wb-incomplete", "true");
    const bannerMain = el("div", "wb-decision-outcome-main");
    const bannerHead = el("div", "wb-decision-outcome-head");
    if (isIncompleteLocked) {
      bannerHead.appendChild(renderStatusBadge("gate-incomplete", "wait"));
      bannerHead.appendChild(el("strong", "wb-decision-outcome-title", `· Incomplete decision record (missing ${missingLockedFields.join(", ")})`));
      if (hasDecisionSource && gate.decisionSource) {
        bannerHead.appendChild(el("span", "wb-decision-outcome-meta wb-decision-source", gate.decisionSource));
      }
    } else if (isLocked) {
      bannerHead.appendChild(renderStatusBadge("Locked", "locked"));
      if (chosenOption) {
        bannerHead.appendChild(el("strong", "wb-decision-outcome-title wb-decision-chosen-label", `· ${chosenOption.label}`));
      }
      if (hasDecisionSource && gate.decisionSource) {
        bannerHead.appendChild(el("span", "wb-decision-outcome-meta wb-decision-source", gate.decisionSource));
      }
    } else if (isOverturned) {
      bannerHead.appendChild(renderStatusBadge("Overturned", "overturned"));
      if (hasDecisionSource && gate.decisionSource) {
        bannerHead.appendChild(el("span", "wb-decision-outcome-meta wb-decision-source", gate.decisionSource));
      }
    } else {
      bannerHead.appendChild(renderStatusBadge("Open Decision", "open"));
    }
    bannerMain.appendChild(bannerHead);
    const isSettledLocked = isLocked && !isIncompleteLocked;
    if (isLocked && hasRationale && gate.rationale) {
      bannerMain.appendChild(elRich("p", "wb-decision-outcome-rationale wb-decision-rationale-lead", gate.rationale));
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
        const refBtn = el("button", "wb-decision-ref-chip", `${ref.code} ${ref.label} ↗`);
        refBtn.type = "button";
        refBtn.setAttribute("data-wb-ref-target", ref.targetId);
        refBtn.addEventListener("click", () => {
          if (ref.targetId)
            store.selectTarget(ref.targetId);
          else if (ref.pageId)
            store.navigatePage(ref.pageId);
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
    let detailHost = card;
    if (isSettledLocked) {
      const details = document.createElement("details");
      details.className = "wb-decision-details";
      const selectedTid = store.getState().selectedTargetId;
      if (selectedTid && gate.options.some((o) => o.targetId && o.targetId === selectedTid)) {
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
    const optionsGrid = el("div", "wb-decision-options");
    for (const opt of gate.options) {
      const oid = optIdOf(opt);
      const isChosen = Boolean(gate.selectedOptionId && oid === gate.selectedOptionId);
      const isRec = Boolean(opt.recommended || gate.recommendedOptionId && oid === gate.recommendedOptionId);
      const col = el("div", `wb-decision-option wb-option-card${isChosen ? " is-chosen" : ""}${isRec ? " is-recommended" : ""}`);
      if (opt.targetId)
        col.setAttribute("data-wb-target", opt.targetId);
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
        col.appendChild(renderCodePane(opt.previewCode, opt.previewLanguage ?? "json"));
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
      for (const p of opt.pros)
        prosUl.appendChild(elRich("li", "", p));
      prosBox.appendChild(prosUl);
      const consBox = el("div", "wb-tradeoff-col");
      consBox.appendChild(el("span", "wb-tradeoff-heading wb-status-stop", "Cons"));
      const consUl = el("ul", "wb-tradeoff-list");
      for (const c of opt.cons)
        consUl.appendChild(elRich("li", "", c));
      consBox.appendChild(consUl);
      trade.append(prosBox, consBox);
      col.appendChild(trade);
      const actions = el("div", "wb-decision-option-actions");
      const commentBtn = el("button", "wb-btn wb-btn-ghost", "Comment on Option");
      commentBtn.type = "button";
      commentBtn.addEventListener("click", () => {
        store.openFeedbackForTarget(opt.targetId ?? gate.targetId, "approve-candidate", `${gate.title} — ${opt.label}`, `Regarding ${opt.label}: `);
      });
      actions.appendChild(commentBtn);
      col.appendChild(actions);
      optionsGrid.appendChild(col);
    }
    detailHost.appendChild(optionsGrid);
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
        const rowValues = crow && typeof crow.values === "object" && crow.values !== null ? crow.values : {};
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
    const hasReversal = typeof gate.reversalEvidence === "string" && gate.reversalEvidence.trim().length > 0;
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
          head.appendChild(el("span", "wb-badge wb-status-neutral", `prefers ${matched?.label ?? st.prefersOptionId}`));
        }
        if (st.provenance)
          head.appendChild(renderProvenanceStamp(st.provenance));
        row.append(head, elRich("p", "wb-stance-note", st.note));
        list.appendChild(row);
      }
      stancesBox.appendChild(list);
      detailHost.appendChild(stancesBox);
    }
    return card;
  }
  function renderLivePreviewSvg(kind, values) {
    const svg = document.createElementNS(SVG_NS2, "svg");
    svg.setAttribute("viewBox", "0 0 360 210");
    svg.setAttribute("width", "100%");
    svg.setAttribute("class", "wb-parity-svg");
    const num = (key, fallback) => {
      const v = values[key];
      return typeof v === "number" ? v : fallback;
    };
    const bool = (key, fallback) => {
      const v = values[key];
      return typeof v === "boolean" ? v : fallback;
    };
    const str = (key, fallback) => {
      const v = values[key];
      return typeof v === "string" ? v : fallback;
    };
    if (kind === "bar-chart") {
      const gap = num("barGap", num("gap", 12));
      const radius2 = num("radius", 6);
      const showLabels = bool("showLabels", true);
      const scale = num("scale", 1);
      const bars = [
        { label: "A", val: 0.72 },
        { label: "B", val: 0.92 },
        { label: "C", val: 0.54 },
        { label: "D", val: 0.84 }
      ];
      const plotW = 300;
      const barW = Math.max(16, (plotW - gap * (bars.length - 1)) / bars.length);
      bars.forEach((b, idx) => {
        const bh = Math.max(16, Math.min(148, b.val * 135 * scale));
        const x = 30 + idx * (barW + gap);
        const y = 175 - bh;
        const r = document.createElementNS(SVG_NS2, "rect");
        r.setAttribute("x", String(x));
        r.setAttribute("y", String(y));
        r.setAttribute("width", String(barW));
        r.setAttribute("height", String(bh));
        r.setAttribute("rx", String(radius2));
        r.setAttribute("class", idx === 1 ? "wb-parity-accent-bar" : "wb-parity-bar");
        svg.appendChild(r);
        if (showLabels) {
          const t = document.createElementNS(SVG_NS2, "text");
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
      const radius2 = num("radius", 10);
      const borderW = num("borderWidth", 1);
      const tone = str("tone", "focal");
      const swatches = [
        { x: 24, label: "Canvas", cls: "wb-el-1" },
        { x: 132, label: "Surface", cls: "wb-el-2" },
        { x: 240, label: `Accent (${tone})`, cls: "wb-parity-accent-bar" }
      ];
      for (const s of swatches) {
        const r = document.createElementNS(SVG_NS2, "rect");
        r.setAttribute("x", String(s.x));
        r.setAttribute("y", "36");
        r.setAttribute("width", "96");
        r.setAttribute("height", "112");
        r.setAttribute("rx", String(radius2));
        r.setAttribute("stroke-width", String(borderW));
        r.setAttribute("class", `wb-node-rect ${s.cls}`);
        svg.appendChild(r);
        const t = document.createElementNS(SVG_NS2, "text");
        t.setAttribute("x", String(s.x + 48));
        t.setAttribute("y", "170");
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("class", "wb-node-label");
        t.textContent = s.label;
        svg.appendChild(t);
      }
      return svg;
    }
    const radius = num("radius", 12);
    const pad = num("padding", 16);
    const strokeW = num("strokeWidth", 1.5);
    const showGrid = bool("showGrid", true);
    const dense = bool("compact", false);
    const variant = str("variant", "standard");
    if (showGrid) {
      for (let gx = 20;gx < 360; gx += 20) {
        const line = document.createElementNS(SVG_NS2, "line");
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
    const outer = document.createElementNS(SVG_NS2, "rect");
    outer.setAttribute("x", "30");
    outer.setAttribute("y", String(cardY));
    outer.setAttribute("width", "300");
    outer.setAttribute("height", String(cardH));
    outer.setAttribute("rx", String(radius));
    outer.setAttribute("stroke-width", String(strokeW));
    outer.setAttribute("class", "wb-node-rect wb-el-2");
    svg.appendChild(outer);
    const innerR = Math.max(2, radius - Math.round(pad / 3));
    const inner = document.createElementNS(SVG_NS2, "rect");
    inner.setAttribute("x", String(30 + pad));
    inner.setAttribute("y", String(cardY + pad));
    inner.setAttribute("width", String(Math.max(80, 300 - pad * 2)));
    inner.setAttribute("height", String(Math.max(40, cardH - pad * 2)));
    inner.setAttribute("rx", String(innerR));
    inner.setAttribute("class", "wb-node-rect wb-el-3");
    svg.appendChild(inner);
    const label = document.createElementNS(SVG_NS2, "text");
    label.setAttribute("x", String(30 + pad + 14));
    label.setAttribute("y", String(cardY + pad + 26));
    label.setAttribute("class", "wb-node-label");
    label.textContent = `mode=${variant} · r=${radius}px · pad=${pad}px`;
    svg.appendChild(label);
    const sub = document.createElementNS(SVG_NS2, "text");
    sub.setAttribute("x", String(30 + pad + 14));
    sub.setAttribute("y", String(cardY + pad + 46));
    sub.setAttribute("class", "wb-node-sublabel");
    sub.textContent = `innerRadius=${innerR}px · stroke=${strokeW}px`;
    svg.appendChild(sub);
    return svg;
  }
  function interpolateTemplate(template, values) {
    return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key) => {
      const val = values[key];
      return val === undefined ? `{{${key}}}` : String(val);
    });
  }
  function renderSpecCodeParityPanel(parity, store, options) {
    const panel = el("div", "wb-view wb-parity-panel");
    if (parity.targetId)
      panel.setAttribute("data-wb-target", parity.targetId);
    const header = el("div", "wb-view-header");
    if (!options?.hideTitle) {
      header.appendChild(el("h3", "wb-card-title", parity.title));
    }
    const controlsRight = el("div", "wb-parity-mode-bar");
    const hasBeforeAfter = Boolean(parity.beforeCode && parity.afterCode);
    const hasProseDiff = Boolean(parity.beforeProse && parity.afterProse);
    let activeView = parity.mode === "prose-diff" && hasProseDiff ? "prose" : "after";
    const paramState = {};
    for (const p of parity.parameters ?? []) {
      paramState[p.key] = p.value;
    }
    const split = el("div", "wb-parity-split");
    const visualPane = el("div", "wb-parity-visual");
    const codeSlot = el("div", "wb-parity-code-slot");
    split.append(visualPane, codeSlot);
    const renderParityContents = () => {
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
          stageBox.appendChild(el("span", `wb-badge ${activeView === "after" ? "wb-status-ok" : "wb-status-neutral"}`, activeView === "after" ? parity.afterLabel ?? "After (Target)" : parity.beforeLabel ?? "Before (Baseline)"));
        }
        stageBox.appendChild(renderLivePreviewSvg(parity.previewKind ?? "svg-card", {
          ...paramState,
          variant: activeView === "before" ? "before" : String(paramState["variant"] ?? "after")
        }));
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
      const rawCode = activeView === "before" && parity.beforeCode ? parity.beforeCode : parity.codeTemplate ? interpolateTemplate(parity.codeTemplate, paramState) : activeView === "after" && parity.afterCode ? parity.afterCode : activeView === "prose" ? parity.afterCode ?? parity.code ?? "" : parity.code ?? parity.afterCode ?? "";
      if (rawCode.trim().length > 0) {
        codeSlot.hidden = false;
        split.classList.remove("is-single-pane");
        codeSlot.appendChild(renderCodePane(rawCode, parity.language, {
          sourcePath: parity.sourcePath,
          sourceLine: parity.sourceLine
        }));
      } else {
        codeSlot.hidden = true;
        split.classList.add("is-single-pane");
      }
    };
    let btnBefore = null;
    let btnAfter = null;
    let btnProse = null;
    const syncButtons = () => {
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
      inspectBtn.addEventListener("click", () => store.selectTarget(parity.targetId));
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
  function renderAssetSpecimenGrid(grid, store, options) {
    const root = el("div", "wb-view wb-specimen-grid");
    if (grid.targetId)
      root.setAttribute("data-wb-target", grid.targetId);
    let activeGround = grid.defaultGround ?? "light";
    let mode25D = false;
    let activeTab = grid.tiers[0]?.tierId ?? "runtime";
    const header = el("div", "wb-view-header");
    if (!options?.hideTitle) {
      header.appendChild(el("h3", "wb-card-title", grid.title));
    }
    const controls = el("div", "wb-specimen-controls");
    const groundGroup = el("div", "wb-segmented");
    const grounds = ["light", "dark", "checker"];
    const groundBtns = new Map;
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
    const syncGroundButtons = () => {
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
    const tabBar = el("div", "wb-facet-bar");
    const tabBtns = new Map;
    const addTab = (id, label) => {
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
    const syncTabs = () => {
      for (const [id, btn] of tabBtns.entries()) {
        btn.classList.toggle("is-active", id === activeTab);
        btn.setAttribute("aria-pressed", String(id === activeTab));
      }
    };
    root.appendChild(tabBar);
    const body = el("div", "wb-specimen-body");
    root.appendChild(body);
    const groundClass = () => `wb-ground-${activeGround}`;
    const renderBody = () => {
      body.innerHTML = "";
      if (activeTab === "runtime" && grid.runtimeComparisons) {
        for (const group of grid.runtimeComparisons) {
          const gWrap = el("div", "wb-runtime-group");
          gWrap.appendChild(el("h4", "wb-subheading", group.label));
          const row = el("div", "wb-runtime-grid");
          for (const variant of group.variants) {
            const card = el("div", "wb-card wb-specimen-card");
            if (variant.targetId)
              card.setAttribute("data-wb-target", variant.targetId);
            const top = el("div", "wb-specimen-card-head");
            top.appendChild(el("strong", "", variant.label));
            const rtBadgeWrap = el("span", "wb-runtime-badge");
            const rtIco = createRuntimeIcon(variant.runtime, 14, variant.provenance?.runtime ?? variant.provenance?.model);
            if (rtIco)
              rtBadgeWrap.appendChild(rtIco);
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
            if (variant.notes)
              card.appendChild(elRich("p", "wb-specimen-note", variant.notes));
            const foot = el("div", "wb-specimen-foot");
            const harvestBtn = el("button", "wb-btn wb-btn-ghost", "Report a difference");
            harvestBtn.type = "button";
            harvestBtn.addEventListener("click", () => {
              store.openFeedbackForTarget(variant.targetId ?? grid.targetId ?? group.groupId, "harvest-gap", `${group.label} · ${variant.label} (${variant.runtime})`, `Harvested visual/implementation gap from ${variant.runtime} specimen "${variant.label}": `);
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
      if (!tier)
        return;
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
          if (item.sourcePath)
            miss.appendChild(el("code", "", item.sourcePath));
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
          stage.appendChild(el("div", "wb-asset-unavailable", `asset-unavailable (${item.sourcePath ?? item.itemId})`));
        }
        card.appendChild(stage);
        if (item.tags && item.tags.length > 0) {
          const tagRow = el("div", "wb-specimen-tags");
          for (const t of item.tags)
            tagRow.appendChild(el("span", "wb-chip", t));
          card.appendChild(tagRow);
        }
        const foot = el("div", "wb-specimen-foot");
        const inspectBtn = el("button", "wb-btn wb-btn-ghost", "Inspect");
        inspectBtn.type = "button";
        inspectBtn.addEventListener("click", () => store.selectTarget(item.targetId));
        const harvestBtn = el("button", "wb-btn wb-btn-ghost", "Report a difference");
        harvestBtn.type = "button";
        harvestBtn.addEventListener("click", () => {
          store.openFeedbackForTarget(item.targetId, "harvest-gap", `${tier.label} · ${item.title}`, `Harvested concept-vs-build gap on "${item.title}": `);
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
  function renderTaskCoverageGraph(graph, page, store, sectionTitle) {
    const root = el("div", "wb-view wb-dag-stage");
    if (graph.targetId)
      root.setAttribute("data-wb-target", graph.targetId);
    const planningMode = graph.planningMode ?? page.planningMode ?? "planned";
    const suppressInnerTitle = Boolean(sectionTitle && (sectionTitle.trim().length > 0 || graph.title.trim().toLowerCase() === sectionTitle.trim().toLowerCase()));
    if (planningMode === "skipped-cowork" && graph.tasks.length === 0) {
      const header = el("div", "wb-view-header");
      if (!suppressInnerTitle) {
        header.appendChild(el("h3", "wb-card-title", graph.title));
      }
      header.appendChild(renderStatusBadge("Direct Execution", "neutral"));
      root.appendChild(header);
      const contract = graph.topicContract ?? page.topicContract;
      const box = el("div", "wb-topic-contract");
      box.appendChild(el("p", "wb-contract-banner", "Direct execution without a separate planning phase. Showing the recorded topic contract."));
      if (contract) {
        if (contract.targetId)
          box.setAttribute("data-wb-target", contract.targetId);
        box.appendChild(el("h4", "wb-subheading", contract.title));
        box.appendChild(elRich("p", "", contract.summary));
        if (contract.scope && contract.scope.length > 0) {
          box.appendChild(el("strong", "", "Agreed Scope"));
          const ul = el("ul", "wb-tradeoff-list");
          for (const s of contract.scope)
            ul.appendChild(elRich("li", "", s));
          box.appendChild(ul);
        }
        if (contract.nonGoals && contract.nonGoals.length > 0) {
          box.appendChild(el("strong", "", "Out of Scope"));
          const ul = el("ul", "wb-tradeoff-list");
          for (const ng of contract.nonGoals)
            ul.appendChild(elRich("li", "", ng));
          box.appendChild(ul);
        }
      }
      root.appendChild(box);
      return {
        element: root,
        setSelectedTarget: () => {},
        destroy: () => {}
      };
    }
    const doneCount = graph.goalProgress?.completed ?? graph.tasks.filter((t) => t.status === "done").length;
    const inProgressCount = graph.tasks.filter((t) => t.status === "in-progress").length;
    const blockedCount = graph.tasks.filter((t) => t.status === "blocked").length;
    const totalCount = graph.goalProgress?.total ?? graph.tasks.length;
    const pct = totalCount > 0 ? Math.round(doneCount / totalCount * 100) : 0;
    const allDone = totalCount > 0 && doneCount >= totalCount;
    const taskById = new Map(graph.tasks.map((t) => [t.taskId, t]));
    const waveMemo = new Map;
    const visitingWave = new Set;
    const getWaveDepth = (taskId) => {
      const cached = waveMemo.get(taskId);
      if (cached !== undefined)
        return cached;
      if (visitingWave.has(taskId))
        return 0;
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
    const topoTasks = graph.tasks.map((task, idx) => ({ task, idx, wave: getWaveDepth(task.taskId) })).sort((a, b) => a.wave !== b.wave ? a.wave - b.wave : a.idx - b.idx).map((entry) => entry.task);
    const activeTask = topoTasks.find((t) => t.status === "in-progress");
    const blockedTask = topoTasks.find((t) => t.status === "blocked");
    const queuedTasks = topoTasks.filter((t) => t.status === "queued");
    const readyNextTask = queuedTasks.find((t) => t.dependsOn.every((depId) => {
      const dep = taskById.get(depId);
      return dep !== undefined && dep.status === "done";
    }));
    const focusSuffix = activeTask ? `Active: ${activeTask.taskId} ${activeTask.title}` : blockedTask ? `Blocked: ${blockedTask.taskId} ${blockedTask.title}` : readyNextTask ? `Next: ${readyNextTask.taskId} ${readyNextTask.title}` : queuedTasks.length > 0 ? `Waiting: ${queuedTasks.length} queued ${queuedTasks.length === 1 ? "task awaits" : "tasks await"} unfinished prerequisites` : allDone ? "All tasks complete" : "";
    const focusBar = el("div", "wb-plan-focus-bar");
    const focusLeft = el("div", "wb-dag-header-left");
    if (!suppressInnerTitle) {
      focusLeft.appendChild(el("h3", "wb-card-title", graph.title));
    }
    if (planningMode === "skipped-cowork") {
      focusLeft.appendChild(renderStatusBadge("Direct Execution", "neutral"));
    }
    focusLeft.appendChild(renderStatusBadge(`${doneCount} / ${totalCount} done (${pct}%)`, allDone ? "done" : blockedCount > 0 ? "blocked" : "in-progress", "wb-tabular"));
    if (focusSuffix) {
      focusLeft.appendChild(el("span", "wb-plan-focus-text", `· ${focusSuffix}`));
    }
    focusBar.appendChild(focusLeft);
    if (graph.asOfCommit) {
      const commitNote = el("span", "wb-row-meta wb-tabular", `as of @${graph.asOfCommit.slice(0, 8)}${graph.asOfAt ? ` · ${graph.asOfAt.slice(0, 10)}` : ""}`);
      focusBar.appendChild(commitNote);
    }
    root.appendChild(focusBar);
    const track = el("div", "wb-progress-track wb-dag-progress");
    const segOkW = totalCount > 0 ? Math.min(100, doneCount / totalCount * 100) : 0;
    const segWaitW = totalCount > 0 ? Math.min(100 - segOkW, inProgressCount / totalCount * 100) : 0;
    const segStopW = totalCount > 0 ? Math.min(100 - segOkW - segWaitW, blockedCount / totalCount * 100) : 0;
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
    let selectedTaskId = null;
    const taskByTarget = new Map(graph.tasks.map((t) => [t.targetId, t]));
    const rowByTaskId = new Map;
    const syncMatrixHighlight = () => {
      for (const [tid, tr] of rowByTaskId.entries()) {
        tr.classList.toggle("is-selected", tid === selectedTaskId);
      }
    };
    const dagSpec = buildTaskDagSpec(graph);
    const dagHandle = createInteractiveFigureStage(dagSpec, {
      selectedTargetId: store.getState().selectedTargetId,
      hideTitle: true,
      onSelectTarget: (targetId) => {
        const task = taskByTarget.get(targetId);
        if (task) {
          selectedTaskId = task.taskId;
          syncMatrixHighlight();
        }
        store.selectTarget(targetId);
      }
    });
    root.appendChild(dagHandle.element);
    const hasMilestones = Boolean(graph.milestones && graph.milestones.length > 0 && graph.tasks.some((t) => Boolean(t.milestoneId)));
    const tableWrap = el("div", "wb-table-scroll wb-dag-matrix-wrap");
    const table = el("table", "wb-data-table wb-delivery-matrix");
    table.setAttribute("aria-label", graph.title);
    const thead = document.createElement("thead");
    const hrow = document.createElement("tr");
    const headers = hasMilestones ? ["Task", "Milestone", "Status", "Depends On", "Agent", "Commit"] : ["Task", "Status", "Depends On", "Agent", "Commit"];
    for (const col of headers) {
      hrow.appendChild(el("th", "", col));
    }
    thead.appendChild(hrow);
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    const msLabels = new Map((graph.milestones ?? []).map((m) => [m.milestoneId, m.label]));
    const selectTaskRow = (task, alsoInspect) => {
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
        tr.appendChild(el("td", "", msId ? msLabels.get(msId) ?? msId : "—"));
      }
      const statusTd = el("td");
      const taskStatusLabel = task.status === "done" ? "Complete" : task.status === "in-progress" ? "In progress" : task.status === "queued" ? "Planned" : task.status === "blocked" ? "Blocked" : task.status;
      statusTd.appendChild(renderStatusBadge(taskStatusLabel, task.status));
      tr.appendChild(statusTd);
      tr.appendChild(el("td", "wb-mono-cell", task.dependsOn.length > 0 ? task.dependsOn.join(", ") : "—"));
      const agentText = formatAgentAttribution(task.agent, task.owner);
      const agentTd = el("td", "wb-row-meta-cell");
      const taskRtIco = createRuntimeIcon(task.agent?.runtime ?? task.provenance?.runtime, 14, task.agent?.model ?? task.provenance?.model ?? task.owner);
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
          const nextTask = graph.tasks[idx + 1];
          rowByTaskId.get(nextTask.taskId)?.focus();
          selectTaskRow(nextTask, false);
        } else if (ev.key === "ArrowUp" && idx > 0) {
          ev.preventDefault();
          const prevTask = graph.tasks[idx - 1];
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
      setSelectedTarget(targetId) {
        dagHandle.setSelectedTarget(targetId);
        if (targetId && taskByTarget.has(targetId)) {
          selectedTaskId = taskByTarget.get(targetId).taskId;
        } else if (!targetId) {
          selectedTaskId = null;
        }
        syncMatrixHighlight();
      },
      destroy() {
        dagHandle.destroy();
      }
    };
  }
  var STRICT_CHECK_STATUSES = new Set([
    "passed",
    "failed",
    "not run",
    "inconclusive",
    "stale-needs-rerun"
  ]);
  function renderEvidenceLedgerTable(ledger, revision, store, filterBus, sectionId, options) {
    const root = el("div", "wb-view wb-ledger-table wb-table-wrap");
    root.setAttribute("data-ledger-id", ledger.ledgerId);
    if (ledger.targetId)
      root.setAttribute("data-wb-target", ledger.targetId);
    const revCommit = revision.commit?.trim() ?? "";
    const ledgerCommit = ledger.subjectCommit?.trim() ?? "";
    const isVerificationLedger = ledger.variant === "verification";
    const ledgerStale = ledger.stale === true || isVerificationLedger && (!revCommit || Boolean(ledgerCommit && ledgerCommit !== revCommit));
    const isStale = (row) => {
      if (ledgerStale)
        return true;
      if (row.stale === true || row.status === "stale-needs-rerun")
        return true;
      if (!isVerificationLedger)
        return false;
      const rowCommit = row.commit?.trim() ?? "";
      if (rowCommit && rowCommit !== revCommit)
        return true;
      return false;
    };
    const anyRowStale = ledger.rows.some((row) => isStale(row));
    const verificationSummaryStale = isVerificationLedger && (ledgerStale || anyRowStale);
    const activeFilters = new Map;
    let searchQuery = "";
    let sortKey = "rowId";
    let sortDir = 1;
    const expandedRows = new Set;
    const facetDefs = ledger.facets ?? [
      { key: "bucket", label: "Bucket" },
      { key: "category", label: "Category" },
      { key: "severity", label: "Severity" },
      { key: "status", label: "Status" }
    ];
    const getRowFacetValue = (row, key) => {
      if (key === "category")
        return row.category;
      if (key === "severity")
        return row.severity;
      if (key === "bucket")
        return row.bucket;
      if (key === "status")
        return isStale(row) ? "stale-needs-rerun" : row.status;
      const f = row.fields?.[key];
      return f !== undefined ? String(f) : undefined;
    };
    const hasMultiValueFacet = facetDefs.some((def) => {
      const vals = def.values && def.values.length > 0 ? def.values : Array.from(new Set(ledger.rows.map((r) => getRowFacetValue(r, def.key)).filter((v) => Boolean(v))));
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
    if (ledger.summaryCards && ledger.summaryCards.length > 0) {
      const strip = el("div", "wb-metrics-strip");
      for (const s of ledger.summaryCards) {
        const c = el("div", `wb-metric-pill ${statusClass(verificationSummaryStale ? "stale-needs-rerun" : s.tone)}`);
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
    const facetBar = el("div", "wb-facet-bar");
    const syncSummaryFromLocal = () => {
      if (filterBus) {
        filterBus.notifyLedgerFilters(ledger.ledgerId, new Map(activeFilters));
      }
    };
    const renderFacets = () => {
      facetBar.innerHTML = "";
      if (isCompactLedger && activeFilters.size === 0) {
        facetBar.hidden = true;
        return;
      }
      facetBar.hidden = false;
      for (const def of facetDefs) {
        const vals = def.values && def.values.length > 0 ? def.values : Array.from(new Set(ledger.rows.map((r) => getRowFacetValue(r, def.key)).filter((v) => Boolean(v))));
        if (vals.length === 0)
          continue;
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
            if (active)
              activeFilters.delete(def.key);
            else
              activeFilters.set(def.key, val);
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
    const getSortValue = (row, key) => {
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
    const renderTable = () => {
      const filtered = ledger.rows.filter((row) => {
        for (const [k, v] of activeFilters.entries()) {
          if (getRowFacetValue(row, k) !== v)
            return false;
        }
        if (searchQuery) {
          const extraFields = row.fields ? Object.values(row.fields).map((v) => String(v)) : [];
          const loose = row;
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
            ...row.tags ?? []
          ].join(" ").toLowerCase();
          if (!hay.includes(searchQuery))
            return false;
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
      const cols = ledger.columns ?? (ledger.variant === "reviews" ? [
        { key: "title", label: "Review", sortable: true },
        { key: "category", label: "Scope", sortable: true },
        { key: "status", label: "Verdict", sortable: true },
        { key: "commit", label: "Reviewed subject", sortable: true },
        { key: "iterations", label: "Iterations", sortable: true },
        { key: "reviewer", label: "Reviewer", sortable: true }
      ] : [
        { key: "rowId", label: "ID", sortable: true },
        {
          key: "title",
          label: ledger.variant === "verification" ? "Check" : "Item",
          sortable: true
        },
        { key: "category", label: "Category", sortable: true },
        { key: "status", label: "Status", sortable: true },
        { key: "sourcePath", label: "Source", sortable: true }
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
          const arrow = sortKey === col.key ? sortDir === 1 ? " ↑" : " ↓" : "";
          btn.textContent = `${col.label}${arrow}`;
          btn.addEventListener("click", () => {
            if (sortKey === col.key)
              sortDir = sortDir === 1 ? -1 : 1;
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
              const strictWarning = ledger.variant === "verification" && !STRICT_CHECK_STATUSES.has(rawStatus);
              if (stale) {
                td.appendChild(renderStatusBadge("stale-needs-rerun", "stale-needs-rerun"));
                if (rawStatus && rawStatus !== "stale-needs-rerun") {
                  td.appendChild(el("span", ledger.variant === "reviews" ? "wb-row-meta" : "wb-chip", `recorded: ${rawStatus}`));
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
              const revRtIco = createRuntimeIcon(row.agent?.runtime ?? row.provenance?.runtime, 14, row.agent?.model ?? row.provenance?.model ?? row.reviewer);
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
                  const staleMetric = el("span", "wb-row-meta wb-tabular wb-status-stop", stripped ? `stale (recorded: ${stripped})` : "stale — rerun required");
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
            if (expanded)
              expandedRows.delete(row.rowId);
            else
              expandedRows.add(row.rowId);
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
              meta.appendChild(el("span", isReviewsEvidence ? `wb-row-meta wb-tabular${stale ? " wb-status-stop" : ""}` : `wb-chip ${stale ? "wb-status-stop" : ""}`, effectiveCommit ? `commit: ${effectiveCommit.slice(0, 8)}${stale ? " (stale-needs-rerun)" : ""}` : "commit: missing (stale-needs-rerun)"));
            }
            const reviewerMeta = isReviewsEvidence ? formatAgentAttribution(row.agent, row.reviewer) : row.reviewer ?? "";
            if (reviewerMeta) {
              meta.appendChild(el("span", isReviewsEvidence ? "wb-row-meta" : "wb-chip", `reviewer: ${reviewerMeta}`));
            }
            if (isReviewsEvidence && row.fields?.["iterations"] !== undefined) {
              meta.appendChild(el("span", "wb-row-meta wb-tabular", `iterations: ${row.fields["iterations"]}`));
            }
            if (row.provenance)
              meta.appendChild(renderProvenanceStamp(row.provenance));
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
        applyFilter(key, value) {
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
        }
      });
    }
    renderFacets();
    renderTable();
    return root;
  }
  function renderOntologyTable(rows, store) {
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
      "Properties"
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
      tr.append(nameTd, elRich("td", "", row.ontology.definition), elRich("td", "", row.ontology.responsibility), elRich("td", "", row.ontology.boundary), elRich("td", "", row.ontology.relations), elRich("td", "", row.ontology.dependencies), elRich("td", "wb-mono-cell", row.ontology.properties));
      tr.style.cursor = "pointer";
      tr.addEventListener("click", () => store.selectTarget(row.targetId));
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    card.appendChild(wrap);
    return card;
  }
  function renderReviewVerdicts(verdicts, revision, store, sectionSubjectCommit) {
    const grid = el("div", "wb-verdict-grid");
    const revCommit = revision.commit?.trim() ?? "";
    const sectionCommit = sectionSubjectCommit?.trim() ?? "";
    const sectionStale = Boolean(sectionCommit && sectionCommit !== revCommit);
    for (const v of verdicts) {
      const verdictCommit = v.subjectCommit?.trim() ?? "";
      const stale = !revCommit || sectionStale || v.stale === true || v.verdict === "stale-needs-rerun" || Boolean(verdictCommit && verdictCommit !== revCommit);
      const verdictLabel = stale ? "stale-needs-rerun" : v.verdict;
      const card = el("article", `wb-card wb-verdict-card ${statusClass(verdictLabel)}`);
      card.setAttribute("data-wb-target", v.targetId);
      const head = el("div", "wb-card-header");
      const titleWrap = el("div", "wb-verdict-title-wrap");
      const verdictRtIco = createRuntimeIcon(v.agent?.runtime ?? v.provenance?.runtime, 14, v.agent?.model ?? v.provenance?.model ?? v.reviewer);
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
        badges.appendChild(el("span", "wb-chip", recordedCommit ? `prior ${v.verdict} @${recordedCommit.slice(0, 8)}` : `prior ${v.verdict}`));
      }
      if (v.findingsCount !== undefined) {
        badges.appendChild(el("span", "wb-chip wb-tabular", `${v.findingsCount} findings`));
      }
      head.appendChild(badges);
      card.appendChild(head);
      if (v.provenance)
        card.appendChild(renderProvenanceStamp(v.provenance));
      if (stale) {
        const recordedCommit = verdictCommit || sectionCommit;
        const fromTag = recordedCommit ? `@${recordedCommit.slice(0, 8)}` : "prior commit";
        const targetTag = revCommit ? `@${revCommit.slice(0, 8)}` : "active commit";
        const strippedSummary = v.summary.replace(/^\s*(?:PASS(?:ED)?|ACCEPT(?:ED)?|APPROV(?:ED|E)|CLEAN|GREEN)(?:\s*\([^)]*\))?\s*(?:[:—–-]\s*|$)/i, "").trim();
        const summaryEl = elRich("p", "wb-verdict-summary", strippedSummary ? `Historical verdict from ${fromTag} (rerun required for ${targetTag}): ${strippedSummary}` : `Historical verdict from ${fromTag} (rerun required for ${targetTag}).`);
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
          if (anchor)
            li.appendChild(el("code", "wb-inline-code", anchor));
          if (f.targetId) {
            const jump = el("button", "wb-btn wb-btn-ghost", "Jump");
            jump.type = "button";
            jump.addEventListener("click", () => store.selectTarget(f.targetId));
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
  function renderCodebaseStructure(spec, store, options) {
    const root = el("div", "wb-view wb-codebase-structure");
    root.setAttribute("data-codebase-id", spec.id);
    if (spec.targetId)
      root.setAttribute("data-wb-target", spec.targetId);
    let activeFilter = "all";
    let filterMode = "layer";
    let searchQuery = "";
    const strOrEmpty = (v) => typeof v === "string" ? v.trim() : "";
    const strList = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim().length > 0) : [];
    const uniqueLayers = Array.from(new Set(spec.modules.map((m) => strOrEmpty(m.layer)).filter((l) => l.length > 0)));
    if (uniqueLayers.length === 0) {
      filterMode = "module";
    }
    const moduleNameById = new Map(spec.modules.map((m) => [m.id, m.name]));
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
    const toolbar = el("div", "wb-cb-toolbar");
    const filterGroup = el("div", "wb-cb-filters");
    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "wb-input wb-cb-search";
    searchInput.placeholder = "Filter modules, symbols, methods, anchors…";
    searchInput.setAttribute("aria-label", `Filter ${spec.title}`);
    const depStrip = el("div", "wb-cb-dep-strip");
    const grid = el("div", "wb-cb-grid");
    const renderFilters = () => {
      filterGroup.innerHTML = "";
      const optionsList = [
        { key: "all", label: `All (${spec.modules.length})` },
        ...filterMode === "layer" ? uniqueLayers.map((layer) => ({
          key: `layer:${layer}`,
          label: `${layer} (${spec.modules.filter((m) => strOrEmpty(m.layer) === layer).length})`
        })) : spec.modules.map((m) => ({
          key: `mod:${m.id}`,
          label: m.name
        }))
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
    const renderDepStrip = () => {
      depStrip.innerHTML = "";
      const edges = [];
      for (const mod of spec.modules) {
        for (const depId of strList(mod.dependsOn)) {
          edges.push({
            fromId: mod.id,
            fromName: mod.name,
            toId: depId,
            toName: moduleNameById.get(depId) ?? depId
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
        const depBtn = el("button", `wb-cb-dep-item${isFocused ? " is-active" : ""}`);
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
    const renderGrid = () => {
      grid.innerHTML = "";
      const q = searchQuery;
      const visibleModules = spec.modules.filter((mod) => {
        if (activeFilter.startsWith("layer:")) {
          if (strOrEmpty(mod.layer) !== activeFilter.slice("layer:".length))
            return false;
        } else if (activeFilter.startsWith("mod:")) {
          if (mod.id !== activeFilter.slice("mod:".length))
            return false;
        }
        if (!q)
          return true;
        const modHay = `${mod.id} ${mod.name} ${mod.path} ${strOrEmpty(mod.layer)} ${strOrEmpty(mod.language)} ${strOrEmpty(mod.summary)}`.toLowerCase();
        if (modHay.includes(q))
          return true;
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
            ...methodsArr.map((mt) => `${mt.name} ${mt.signature} ${strOrEmpty(mt.summary)} ${strOrEmpty(mt.anchor)}`)
          ].join(" ").toLowerCase();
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
          modNameBtn.addEventListener("click", () => store.selectTarget(mod.targetId));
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
        const modHayMatches = !q || `${mod.id} ${mod.name} ${mod.path} ${modLayer} ${strOrEmpty(mod.language)} ${modSummary}`.toLowerCase().includes(q);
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
              ...symMethods.map((mt) => `${mt.name} ${mt.signature} ${strOrEmpty(mt.summary)} ${strOrEmpty(mt.anchor)}`)
            ].join(" ").toLowerCase();
            if (!symHay.includes(q))
              continue;
          }
          const symBox = el("div", "wb-cb-symbol");
          symBox.setAttribute("data-symbol-id", sym.id);
          const symTargetId = sym.targetId ?? mod.targetId;
          if (sym.targetId) {
            symBox.setAttribute("data-target-id", sym.targetId);
            symBox.setAttribute("data-wb-target", sym.targetId);
            symBox.tabIndex = 0;
            symBox.setAttribute("role", "button");
            symBox.addEventListener("click", () => store.selectTarget(sym.targetId));
            symBox.addEventListener("keydown", (ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                store.selectTarget(sym.targetId);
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
  function renderProseSection(blocks, store) {
    const wrap = el("div", "wb-prose-grid");
    for (const b of blocks) {
      const card = el("article", "wb-card wb-prose-card");
      if (b.targetId)
        card.setAttribute("data-wb-target", b.targetId);
      const head = el("div", "wb-card-header");
      head.appendChild(el("h3", "wb-card-title", b.heading));
      const anchor = formatSourceAnchor(b.sourcePath, b.sourceLine);
      if (anchor)
        head.appendChild(el("code", "wb-inline-code", anchor));
      card.appendChild(head);
      card.appendChild(elRich("p", "wb-prose-body", b.body));
      if (b.items && b.items.length > 0) {
        const ul = el("ul", "wb-tradeoff-list");
        for (const it of b.items)
          ul.appendChild(elRich("li", "", it));
        card.appendChild(ul);
      }
      if (b.targetId) {
        const foot = el("div", "wb-prose-foot");
        const btn = el("button", "wb-btn wb-btn-ghost", "Inspect");
        btn.type = "button";
        btn.addEventListener("click", () => store.selectTarget(b.targetId));
        foot.appendChild(btn);
        card.appendChild(foot);
      }
      wrap.appendChild(card);
    }
    return wrap;
  }
  function renderInspectorContent(container, target, revision, store, onClose) {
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
      body.appendChild(el("p", "wb-empty-note", "Select any addressable node, card, task, check, or row to inspect its 6-field Ontology, source location, and dependencies."));
      container.appendChild(body);
      return;
    }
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
    let matchedTask = null;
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
      if (matchedTask)
        break;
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
      if (taskAgentLabel)
        tMeta.appendChild(el("span", "wb-row-meta", taskAgentLabel));
      if (matchedTask.domain)
        tMeta.appendChild(el("span", "wb-row-meta", matchedTask.domain));
      if (matchedTask.receiptCommit || matchedTask.provenance) {
        tMeta.appendChild(renderProvenanceStamp(matchedTask.provenance ?? {
          label: "receipt",
          commit: matchedTask.receiptCommit,
          date: matchedTask.receiptAt,
          verified: false
        }));
      }
      taskSec.appendChild(tMeta);
      if (matchedTask.specDetails && matchedTask.specDetails.length > 0) {
        const ul = el("ul", "wb-tradeoff-list");
        for (const detail of matchedTask.specDetails)
          ul.appendChild(elRich("li", "", detail));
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
        taskSec.appendChild(renderCodePane(matchedTask.specCode, matchedTask.specLanguage ?? "typescript", {
          sourcePath: matchedTask.sourcePath,
          sourceLine: matchedTask.sourceLine
        }));
      }
      body.appendChild(taskSec);
    }
    if (target.ontology) {
      const section = el("div", "wb-inspector-section");
      section.appendChild(el("h3", "wb-subheading", "6-Field Ontology"));
      const dl = el("dl", "wb-ontology-dl");
      const fields = [
        ["Definition", target.ontology.definition],
        ["Responsibility", target.ontology.responsibility],
        ["Boundary", target.ontology.boundary],
        ["Relations", target.ontology.relations],
        ["Dependencies", target.ontology.dependencies],
        ["Properties", target.ontology.properties]
      ];
      for (const [label, val] of fields) {
        dl.appendChild(el("dt", "", label));
        dl.appendChild(elRich("dd", "", val));
      }
      section.appendChild(dl);
      body.appendChild(section);
    }
    if (target.io) {
      const ioSec = el("div", "wb-inspector-section");
      ioSec.appendChild(el("h3", "wb-subheading", "Interface & Guards"));
      const groups = [
        ["Inputs", target.io.inputs],
        ["Outputs", target.io.outputs],
        ["Guards", target.io.guards]
      ];
      for (const [label, list] of groups) {
        if (!list || list.length === 0)
          continue;
        ioSec.appendChild(el("span", "wb-inspector-label", label));
        const ul = el("ul", "wb-tradeoff-list");
        for (const item of list)
          ul.appendChild(elRich("li", "", item));
        ioSec.appendChild(ul);
      }
      body.appendChild(ioSec);
    }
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
          jump.addEventListener("click", () => store.selectTarget(rel.targetId));
          li.appendChild(jump);
        } else {
          li.appendChild(el("span", "", rel.label));
        }
        list.appendChild(li);
      }
      relSec.appendChild(list);
      body.appendChild(relSec);
    }
    const relatedDispositions = revision.feedbackDispositions.filter((d) => d.targetId === target.targetId);
    if (relatedDispositions.length > 0) {
      const dispSec = el("div", "wb-inspector-section");
      dispSec.appendChild(el("h3", "wb-subheading", `Feedback history (${relatedDispositions.length})`));
      for (const d of relatedDispositions) {
        const box = el("div", "wb-mini-disposition");
        const row = el("div", "wb-mini-disp-head");
        row.appendChild(el("code", "wb-inline-code", d.commentId));
        row.appendChild(el("span", `wb-badge ${statusClass(d.disposition)}`, d.disposition));
        box.append(row, elRich("p", "", d.requestText));
        if (d.resolutionNote)
          box.appendChild(elRich("p", "wb-disp-note", d.resolutionNote));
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

  // src/feedback.ts
  var INTENTS = [
    { value: "change", label: "Request change" },
    { value: "clarify", label: "Ask a question" },
    { value: "approve-candidate", label: "Endorse option" },
    { value: "harvest-gap", label: "Report a difference" }
  ];
  function buildFeedbackJsonPayload(store, drafts) {
    const state = store.getState();
    return {
      schemaVersion: store.snapshot.schemaVersion,
      sessionId: store.snapshot.sessionId,
      topicId: store.snapshot.topicId,
      rev: state.activeRevId,
      exportedAt: new Date().toISOString(),
      comments: drafts.map((d) => ({
        commentId: d.commentId,
        rev: d.rev,
        artifactId: d.artifactId,
        targetId: d.targetId,
        pageId: d.pageId,
        sourcePath: d.sourcePath,
        sourceLine: d.sourceLine,
        quote: d.quote,
        intent: d.intent,
        requestText: d.requestText,
        createdAt: d.createdAt
      }))
    };
  }
  function formatFeedbackMarkdown(store, drafts) {
    const state = store.getState();
    const lines = [
      `## Workbench Feedback (${store.snapshot.sessionId} / ${store.snapshot.topicId} · ${state.activeRevId})`,
      ""
    ];
    for (const d of drafts) {
      const anchor = formatSourceAnchor(d.sourcePath, d.sourceLine);
      lines.push(`- **[${d.commentId}]** \`${d.intent}\` on \`${d.targetId}\` (artifact: \`${d.artifactId}\`, rev: \`${d.rev}\`${anchor ? `, source: \`${anchor}\`` : ""})`);
      if (d.quote) {
        lines.push(`  > ${d.quote}`);
      }
      lines.push(`  ${d.requestText}`);
    }
    lines.push("");
    lines.push("```json");
    lines.push(JSON.stringify(buildFeedbackJsonPayload(store, drafts), null, 2));
    lines.push("```");
    return lines.join(`
`);
  }
  async function copyTextWithFallback(text, fallbackTextarea) {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    try {
      fallbackTextarea.focus();
      fallbackTextarea.select();
      if (typeof document.execCommand === "function") {
        const ok = Boolean(document.execCommand("copy"));
        if (ok)
          return true;
      }
    } catch {}
    try {
      fallbackTextarea.focus();
      fallbackTextarea.select();
      if (typeof fallbackTextarea.setSelectionRange === "function") {
        fallbackTextarea.setSelectionRange(0, fallbackTextarea.value.length);
      }
    } catch {}
    return false;
  }
  function downloadJsonFile(filename, content) {
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function renderFeedbackDrawer(container, store, onClose) {
    container.innerHTML = "";
    const state = store.getState();
    const revision = store.getActiveRevision();
    const dispositions = revision.feedbackDispositions;
    const header = el("div", "wb-drawer-header");
    const titleGroup = el("div", "wb-drawer-title-group");
    titleGroup.appendChild(el("span", "wb-drawer-kicker", `Feedback · ${state.activeRevId}`));
    titleGroup.appendChild(el("h2", "wb-drawer-title", "Feedback"));
    header.appendChild(titleGroup);
    const closeBtn = el("button", "wb-btn wb-btn-ghost wb-drawer-close", "Close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close feedback drawer (Escape)");
    closeBtn.addEventListener("click", onClose);
    header.appendChild(closeBtn);
    container.appendChild(header);
    const tabs = el("div", "wb-drawer-tabs");
    const draftsTab = el("button", `wb-btn ${state.feedbackTab === "drafts" ? "wb-btn-primary" : "wb-btn-ghost"}`, `Drafts (${state.drafts.length})`);
    draftsTab.type = "button";
    draftsTab.addEventListener("click", () => store.setFeedbackTab("drafts"));
    const dispTab = el("button", `wb-btn ${state.feedbackTab === "dispositions" ? "wb-btn-primary" : "wb-btn-ghost"}`, `Feedback history (${dispositions.length})`);
    dispTab.type = "button";
    dispTab.addEventListener("click", () => store.setFeedbackTab("dispositions"));
    tabs.append(draftsTab, dispTab);
    container.appendChild(tabs);
    const body = el("div", "wb-drawer-body");
    container.appendChild(body);
    if (state.feedbackTab === "dispositions") {
      renderDispositionsTab(body, revision, store);
      return;
    }
    const prefill = state.feedbackPrefill;
    const activePage = store.getActivePage();
    const composerRev = prefill?.composerRev ?? state.activeRevId;
    const isRevMismatch = composerRev !== state.activeRevId;
    const composerRevision = store.getRevisionById(composerRev);
    const composerTargetId = prefill?.targetId ?? state.selectedTargetId;
    const composerTarget = composerTargetId ? composerRevision?.targets[composerTargetId] ?? null : null;
    const composerPage = composerRevision?.pages.find((p) => p.pageId === (prefill?.pageId ?? activePage.pageId)) ?? composerRevision?.pages[0] ?? activePage;
    const targetId = prefill?.targetId ?? composerTarget?.targetId ?? composerPage.pageId;
    const artifactId = prefill?.artifactId ?? composerTarget?.artifactId ?? composerPage.pageId;
    const targetLabel = prefill?.targetLabel ?? composerTarget?.label ?? composerPage.title;
    const pageId = prefill?.pageId ?? composerTarget?.pageId ?? composerPage.pageId;
    const sourcePath = prefill?.sourcePath ?? composerTarget?.sourcePath;
    const sourceLine = prefill?.sourceLine ?? composerTarget?.sourceLine;
    const form = document.createElement("form");
    form.className = "wb-feedback-form";
    form.setAttribute("data-composer-rev", composerRev);
    form.appendChild(el("p", "wb-feedback-reminder", "Comments save locally as review drafts and do not lock decisions until applied."));
    if (isRevMismatch) {
      const revNotice = el("div", "wb-card wb-composer-rev-lock wb-status-wait");
      revNotice.setAttribute("role", "status");
      revNotice.appendChild(el("p", "", `Composer locked to ${composerRev} while viewing ${state.activeRevId}. Saving will record this draft under ${composerRev}, or re-anchor to ${state.activeRevId} to refresh the target quote.`));
      const reanchorBtn = el("button", "wb-btn wb-btn-primary", `Re-anchor to ${state.activeRevId}`);
      reanchorBtn.type = "button";
      reanchorBtn.setAttribute("data-wb-action", "reanchor-composer");
      reanchorBtn.addEventListener("click", () => {
        store.reanchorFeedbackComposerToActiveRev();
      });
      revNotice.appendChild(reanchorBtn);
      form.appendChild(revNotice);
    }
    const targetBox = el("div", "wb-feedback-target-pill");
    targetBox.appendChild(el("span", "wb-inspector-label", "Anchored Target"));
    targetBox.appendChild(el("strong", "", targetLabel));
    const codeMeta = el("div", "wb-feedback-target-codes");
    codeMeta.appendChild(el("code", "wb-inline-code", targetId));
    codeMeta.appendChild(el("code", "wb-inline-code", `rev:${composerRev}`));
    const anchor = formatSourceAnchor(sourcePath, sourceLine);
    if (anchor)
      codeMeta.appendChild(el("code", "wb-inline-code", anchor));
    targetBox.appendChild(codeMeta);
    form.appendChild(targetBox);
    const intentLabel = el("label", "wb-form-field");
    intentLabel.appendChild(el("span", "wb-inspector-label", "Intent"));
    const intentSelect = document.createElement("select");
    intentSelect.className = "wb-select";
    for (const item of INTENTS) {
      const opt = document.createElement("option");
      opt.value = item.value;
      opt.textContent = item.label;
      opt.selected = item.value === (prefill?.intent ?? "change");
      intentSelect.appendChild(opt);
    }
    intentSelect.addEventListener("change", () => {
      store.updateFeedbackPrefillDraft({ intent: intentSelect.value });
    });
    intentLabel.appendChild(intentSelect);
    form.appendChild(intentLabel);
    const quoteLabel = el("label", "wb-form-field");
    quoteLabel.appendChild(el("span", "wb-inspector-label", "Quote / Region (optional)"));
    const quoteInput = document.createElement("input");
    quoteInput.type = "text";
    quoteInput.className = "wb-input";
    quoteInput.placeholder = "Snippet, node caption, or region fallback";
    quoteInput.value = prefill?.quote ?? composerTarget?.quote ?? "";
    quoteInput.addEventListener("input", () => {
      store.updateFeedbackPrefillDraft({ quote: quoteInput.value });
    });
    quoteLabel.appendChild(quoteInput);
    form.appendChild(quoteLabel);
    const reqLabel = el("label", "wb-form-field");
    reqLabel.appendChild(el("span", "wb-inspector-label", "Change Request / Note"));
    const reqTextarea = document.createElement("textarea");
    reqTextarea.className = "wb-textarea";
    reqTextarea.rows = 3;
    reqTextarea.required = true;
    reqTextarea.placeholder = "Describe the exact change, question, or gap for this target…";
    reqTextarea.value = prefill?.requestText ?? "";
    reqTextarea.addEventListener("input", () => {
      store.updateFeedbackPrefillDraft({ requestText: reqTextarea.value });
    });
    reqLabel.appendChild(reqTextarea);
    form.appendChild(reqLabel);
    const formActions = el("div", "wb-form-actions");
    const submitBtn = el("button", "wb-btn wb-btn-primary", isRevMismatch ? `Add Draft (${composerRev})` : "Add Draft");
    submitBtn.type = "submit";
    formActions.appendChild(submitBtn);
    form.appendChild(formActions);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const text = reqTextarea.value.trim();
      if (!text)
        return;
      store.addDraft({
        rev: composerRev,
        targetId,
        artifactId,
        targetLabel,
        pageId,
        sourcePath,
        sourceLine,
        quote: quoteInput.value,
        intent: intentSelect.value,
        requestText: text
      });
    });
    body.appendChild(form);
    const listSec = el("div", "wb-feedback-list-sec");
    listSec.appendChild(el("h3", "wb-subheading", `Saved Drafts (${state.drafts.length})`));
    if (state.drafts.length === 0) {
      if (state.feedbackExportNotice) {
        listSec.appendChild(el("p", "wb-export-status", state.feedbackExportNotice));
      }
      listSec.appendChild(el("p", "wb-empty-note", "No drafts saved for this revision yet. Drafts persist safely across reloads in localStorage."));
    } else {
      for (const d of state.drafts) {
        const card = el("div", "wb-card wb-draft-card");
        const top = el("div", "wb-draft-top");
        top.appendChild(el("code", "wb-inline-code", d.commentId));
        top.appendChild(el("span", "wb-chip", d.intent));
        top.appendChild(el("span", `wb-badge ${statusClass(d.state)}`, d.state));
        card.appendChild(top);
        const targetBtn = el("button", "wb-link-btn", `${d.targetLabel} (${d.targetId})`);
        targetBtn.type = "button";
        targetBtn.addEventListener("click", () => store.selectTarget(d.targetId));
        card.appendChild(targetBtn);
        if (d.quote)
          card.appendChild(el("blockquote", "wb-inspector-quote", d.quote));
        card.appendChild(el("p", "wb-draft-text", d.requestText));
        const foot = el("div", "wb-draft-foot");
        const delBtn = el("button", "wb-btn wb-btn-ghost", "Remove");
        delBtn.type = "button";
        delBtn.addEventListener("click", () => store.removeDraft(d.commentId));
        foot.appendChild(delBtn);
        card.appendChild(foot);
        listSec.appendChild(card);
      }
      const exportSec = el("div", "wb-feedback-export");
      exportSec.appendChild(el("h3", "wb-subheading", "Return Payload (Markdown + JSON)"));
      const mdText = formatFeedbackMarkdown(store, state.drafts);
      const jsonText = JSON.stringify(buildFeedbackJsonPayload(store, state.drafts), null, 2);
      const previewTextarea = document.createElement("textarea");
      previewTextarea.className = "wb-textarea wb-export-textarea";
      previewTextarea.readOnly = true;
      previewTextarea.rows = 8;
      previewTextarea.value = mdText;
      previewTextarea.setAttribute("aria-label", "Exportable feedback payload");
      const statusMsg = el("span", "wb-export-status", state.feedbackExportNotice ?? "");
      const btnRow = el("div", "wb-export-actions");
      const copyMdBtn = el("button", "wb-btn wb-btn-primary", "Copy Markdown + JSON");
      copyMdBtn.type = "button";
      copyMdBtn.setAttribute("data-wb-action", "copy-markdown");
      copyMdBtn.addEventListener("click", async () => {
        const exportedRevId = state.activeRevId;
        const exportedCommentIds = state.drafts.map((d) => d.commentId);
        previewTextarea.value = mdText;
        const ok = await copyTextWithFallback(mdText, previewTextarea);
        if (ok) {
          store.markDraftsCopied(exportedCommentIds, exportedRevId, "Copied to clipboard — paste into manager.");
        } else if (store.getState().activeRevId === exportedRevId) {
          previewTextarea.focus();
          previewTextarea.select();
          statusMsg.textContent = "Clipboard blocked — text selected below for manual copy";
        }
      });
      const copyJsonBtn = el("button", "wb-btn wb-btn-ghost", "Copy JSON");
      copyJsonBtn.type = "button";
      copyJsonBtn.setAttribute("data-wb-action", "copy-json");
      copyJsonBtn.addEventListener("click", async () => {
        const exportedRevId = state.activeRevId;
        const exportedCommentIds = state.drafts.map((d) => d.commentId);
        previewTextarea.value = jsonText;
        const ok = await copyTextWithFallback(jsonText, previewTextarea);
        if (ok) {
          store.markDraftsCopied(exportedCommentIds, exportedRevId, "JSON copied to clipboard.");
        } else if (store.getState().activeRevId === exportedRevId) {
          previewTextarea.focus();
          previewTextarea.select();
          statusMsg.textContent = "Clipboard blocked — text selected below for manual copy";
        }
      });
      const dlBtn = el("button", "wb-btn wb-btn-ghost", "Download .json");
      dlBtn.type = "button";
      dlBtn.setAttribute("data-wb-action", "download-json");
      dlBtn.addEventListener("click", () => {
        const exportedRevId = state.activeRevId;
        const exportedCommentIds = state.drafts.map((d) => d.commentId);
        try {
          downloadJsonFile(`workbench-feedback-${store.snapshot.topicId}-${exportedRevId}.json`, jsonText);
          store.markDraftsCopied(exportedCommentIds, exportedRevId, "Downloaded JSON feedback file.");
        } catch {
          previewTextarea.value = jsonText;
          previewTextarea.focus();
          previewTextarea.select();
          statusMsg.textContent = "Download blocked — JSON selected below for manual copy";
        }
      });
      btnRow.append(copyMdBtn, copyJsonBtn, dlBtn);
      exportSec.append(btnRow, statusMsg, previewTextarea);
      listSec.appendChild(exportSec);
    }
    body.appendChild(listSec);
  }
  function renderDispositionsTab(container, revision, store) {
    const list = revision.feedbackDispositions;
    if (list.length === 0) {
      container.appendChild(el("p", "wb-empty-note", `No reconciled prior-revision feedback dispositions recorded in ${revision.revId}.`));
      return;
    }
    for (const d of list) {
      const targetExists = Boolean(revision.targets[d.targetId]);
      const needsReAnchor = Boolean(d.reAnchorNeeded || !targetExists);
      const card = el("div", "wb-card wb-disposition-card");
      const top = el("div", "wb-draft-top");
      top.appendChild(el("code", "wb-inline-code", d.commentId));
      top.appendChild(el("span", `wb-badge ${statusClass(d.disposition)}`, d.disposition));
      top.appendChild(el("span", "wb-chip", d.intent));
      top.appendChild(el("span", "wb-chip", d.resolvedInRev ? `${d.rev} → ${d.resolvedInRev}` : d.rev));
      if (needsReAnchor) {
        top.appendChild(el("span", "wb-badge wb-status-wait", "re-anchor-needed"));
      }
      card.appendChild(top);
      if (d.quote) {
        card.appendChild(el("blockquote", "wb-inspector-quote", d.quote));
      }
      card.appendChild(el("p", "wb-draft-text", d.requestText));
      if (d.resolutionNote) {
        const res = el("div", "wb-disp-resolution");
        res.appendChild(el("strong", "", "Resolution: "));
        res.appendChild(document.createTextNode(d.resolutionNote));
        card.appendChild(res);
      }
      if (d.evidenceRef) {
        const ev = el("div", "wb-disp-evidence");
        ev.appendChild(el("span", "wb-inspector-label", "Evidence: "));
        ev.appendChild(el("code", "wb-inline-code", d.evidenceRef));
        card.appendChild(ev);
      }
      const foot = el("div", "wb-draft-foot");
      if (targetExists) {
        const jumpBtn = el("button", "wb-btn wb-btn-ghost", `Jump to ${d.targetId}`);
        jumpBtn.type = "button";
        jumpBtn.addEventListener("click", () => store.selectTarget(d.targetId));
        foot.appendChild(jumpBtn);
      } else {
        foot.appendChild(el("span", "wb-reanchor-note", `Target "${d.targetId}" is not present in ${revision.revId}; original comment & quote preserved.`));
      }
      card.appendChild(foot);
      container.appendChild(card);
    }
  }

  // src/main.ts
  var activeInstance = null;
  function isTypingTarget(target) {
    if (!(target instanceof HTMLElement))
      return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }
  function pageIconName(page) {
    switch (page.kind) {
      case "overview":
        return "overview";
      case "topic":
        return "layers";
      case "design":
        return "layers";
      case "discussion":
        return "comment";
      case "plan":
        return "plan";
      case "results":
        return "verification";
      case "verification":
        return "verification";
      case "issues":
        return "issues";
    }
  }
  function mountWorkbench(snapshot, hostElement) {
    if (activeInstance) {
      activeInstance.destroy();
      activeInstance = null;
    }
    const store = new WorkbenchStore(snapshot);
    const shell = hostElement ?? document.querySelector(".wb-shell") ?? (() => {
      const div = el("div", "wb-shell");
      document.body.appendChild(div);
      return div;
    })();
    shell.classList.add("wb-shell");
    shell.innerHTML = "";
    const topbar = el("header", "wb-topbar");
    topbar.setAttribute("role", "banner");
    const railBackdrop = el("div", "wb-rail-backdrop");
    railBackdrop.setAttribute("aria-hidden", "true");
    railBackdrop.addEventListener("click", () => store.setMobileRailOpen(false));
    const rail = el("nav", "wb-rail");
    rail.setAttribute("aria-label", "Workbench navigation");
    const stage = el("main", "wb-stage");
    stage.setAttribute("tabindex", "-1");
    const inspector = el("aside", "wb-inspector");
    inspector.setAttribute("aria-label", "Target Inspector");
    inspector.setAttribute("tabindex", "-1");
    const feedback = el("aside", "wb-feedback");
    feedback.setAttribute("aria-label", "Feedback Drawer");
    feedback.setAttribute("tabindex", "-1");
    const modal = el("div", "wb-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Search Workbench");
    modal.hidden = true;
    shell.append(topbar, railBackdrop, rail, stage, inspector, feedback, modal);
    let lastFocusBeforeDrawer = null;
    let stageHandles = [];
    let scrollObserver = null;
    let renderedStageKey = "";
    const rememberFocus = () => {
      if (document.activeElement instanceof HTMLElement) {
        lastFocusBeforeDrawer = document.activeElement;
      }
    };
    const restoreFocus = () => {
      if (lastFocusBeforeDrawer && document.contains(lastFocusBeforeDrawer)) {
        lastFocusBeforeDrawer.focus();
      } else {
        stage.focus();
      }
      lastFocusBeforeDrawer = null;
    };
    const cleanupStage = () => {
      for (const h of stageHandles)
        h.destroy();
      stageHandles = [];
      if (scrollObserver) {
        scrollObserver.disconnect();
        scrollObserver = null;
      }
    };
    const renderTopbar = () => {
      const state = store.getState();
      const rev = store.getActiveRevision();
      const page = store.getActivePage();
      topbar.innerHTML = "";
      const left = el("div", "wb-topbar-left");
      const mobileMenuBtn = el("button", "wb-btn wb-btn-ghost wb-mobile-menu-btn");
      mobileMenuBtn.type = "button";
      mobileMenuBtn.setAttribute("aria-label", "Toggle navigation menu");
      mobileMenuBtn.setAttribute("aria-expanded", String(state.mobileRailOpen));
      mobileMenuBtn.appendChild(renderIcon("sidebar", "ui", 16));
      mobileMenuBtn.addEventListener("click", () => {
        store.setMobileRailOpen(!store.getState().mobileRailOpen);
      });
      left.appendChild(mobileMenuBtn);
      const crumb = el("div", "wb-breadcrumb");
      crumb.appendChild(el("span", "wb-breadcrumb-project", snapshot.projectTitle));
      crumb.appendChild(el("span", "wb-breadcrumb-sep", "/"));
      if (page.pageCode) {
        crumb.appendChild(el("span", "wb-sno wb-breadcrumb-code wb-tabular", page.pageCode));
      }
      crumb.appendChild(el("strong", "wb-breadcrumb-page", page.title));
      left.appendChild(crumb);
      const center = el("div", "wb-topbar-center");
      if (snapshot.revisions.length > 1) {
        const revSwitcher = el("div", "wb-rev-switcher");
        revSwitcher.setAttribute("role", "group");
        revSwitcher.setAttribute("aria-label", "Revision switcher");
        for (const r of snapshot.revisions) {
          const active = r.revId === rev.revId;
          const btn = el("button", `wb-btn wb-rev-btn${active ? " is-active wb-btn-primary" : " wb-btn-ghost"}`, r.revId);
          btn.type = "button";
          btn.title = r.label;
          btn.setAttribute("aria-pressed", String(active));
          btn.addEventListener("click", () => store.switchRevision(r.revId));
          revSwitcher.appendChild(btn);
        }
        center.appendChild(revSwitcher);
      }
      const right = el("div", "wb-topbar-right");
      const searchBtn = el("button", "wb-btn wb-btn-ghost wb-search-trigger");
      searchBtn.type = "button";
      searchBtn.setAttribute("aria-label", "Search targets and pages");
      searchBtn.title = "Search targets and pages (⌘K / /)";
      searchBtn.appendChild(renderIcon("search", "ui", 15));
      searchBtn.appendChild(el("span", "wb-search-trigger-text", "Search"));
      searchBtn.appendChild(el("kbd", "wb-kbd", "⌘K"));
      searchBtn.addEventListener("click", () => {
        rememberFocus();
        store.setSearchOpen(true);
      });
      const themeLabel = state.themePreference === "system" ? `System (${state.resolvedTheme})` : state.themePreference === "dark" ? "Dark" : "Light";
      const themeBtn = el("button", "wb-btn wb-btn-ghost wb-theme-btn");
      themeBtn.type = "button";
      themeBtn.title = `Theme: ${themeLabel} (click to cycle Light / Dark / System)`;
      themeBtn.setAttribute("aria-label", `Theme: ${themeLabel}`);
      themeBtn.appendChild(renderIcon(state.resolvedTheme === "dark" ? "moon" : "sun", "ui", 15));
      themeBtn.appendChild(el("span", "wb-theme-label", themeLabel));
      themeBtn.addEventListener("click", () => store.cycleThemePreference());
      const fbBtn = el("button", `wb-btn ${state.feedbackOpen ? "wb-btn-primary" : "wb-btn-ghost"} wb-feedback-trigger`);
      fbBtn.type = "button";
      const unsentCount = state.drafts.filter((d) => d.state === "draft").length;
      const totalDrafts = state.drafts.length;
      const fbAriaLabel = unsentCount > 0 ? `Open feedback drawer (${unsentCount} unsent ${unsentCount === 1 ? "draft" : "drafts"})` : "Open feedback drawer";
      fbBtn.setAttribute("aria-label", fbAriaLabel);
      fbBtn.title = fbAriaLabel;
      fbBtn.appendChild(renderIcon("comment", "ui", 15));
      fbBtn.appendChild(el("span", "", "Feedback"));
      if (totalDrafts > 0) {
        fbBtn.appendChild(el("span", `wb-badge ${unsentCount > 0 ? "wb-status-wait" : "wb-status-ok"} wb-tabular`, String(totalDrafts)));
      }
      fbBtn.addEventListener("click", () => {
        if (store.getState().feedbackOpen) {
          store.setFeedbackOpen(false);
          restoreFocus();
        } else {
          rememberFocus();
          store.setFeedbackOpen(true);
        }
      });
      right.append(searchBtn, themeBtn, fbBtn);
      topbar.append(left, center, right);
    };
    const renderRail = () => {
      const state = store.getState();
      const rev = store.getActiveRevision();
      const activePage = store.getActivePage();
      rail.innerHTML = "";
      rail.classList.toggle("is-mobile-open", state.mobileRailOpen);
      railBackdrop.classList.toggle("is-visible", state.mobileRailOpen);
      const railHead = el("div", "wb-rail-header");
      const brand = el("div", "wb-rail-brand");
      brand.appendChild(el("span", "wb-rail-title", snapshot.projectTitle));
      brand.appendChild(el("span", "wb-badge wb-status-neutral", rev.revId));
      railHead.appendChild(brand);
      const collapseBtn = el("button", "wb-btn wb-btn-ghost wb-rail-collapse-btn");
      collapseBtn.type = "button";
      collapseBtn.title = state.railCollapsed ? "Expand navigation rail ([)" : "Collapse navigation rail ([)";
      collapseBtn.setAttribute("aria-label", collapseBtn.title);
      collapseBtn.textContent = state.railCollapsed ? "»" : "«";
      collapseBtn.addEventListener("click", () => store.toggleRailCollapsed());
      railHead.appendChild(collapseBtn);
      rail.appendChild(railHead);
      const list = el("div", "wb-rail-list");
      const kindRank = (p) => {
        if (p.kind === "overview")
          return 0;
        if (p.kind === "topic")
          return 1;
        if (p.kind === "design" || p.group === "Design")
          return 2;
        if (p.kind === "discussion")
          return 3;
        if (p.kind === "plan")
          return 4;
        if (p.kind === "results")
          return 5;
        if (p.kind === "verification")
          return 6;
        return 7;
      };
      const orderedPages = rev.pages.map((p, idx) => ({ p, idx, rank: kindRank(p) })).sort((a, b) => a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx).map((item) => item.p);
      const topicGroups = new Map;
      for (const p of orderedPages) {
        if (p.topicTitle && p.topicTitle.trim()) {
          const key = p.topicTitle.trim();
          const grp = topicGroups.get(key) ?? [];
          grp.push(p);
          topicGroups.set(key, grp);
        }
      }
      const topicGroupedPageIds = new Set;
      for (const grp of topicGroups.values()) {
        if (grp.length > 1) {
          for (const tp of grp)
            topicGroupedPageIds.add(tp.pageId);
        }
      }
      const designPages = orderedPages.filter((p) => !topicGroupedPageIds.has(p.pageId) && (p.kind === "design" || p.group === "Design"));
      const renderedDesignGroup = { done: false };
      const renderedTopicGroups = new Set;
      const emittedPageIds = new Set;
      const appendPageItem = (page, isSubItem = false) => {
        if (emittedPageIds.has(page.pageId))
          return;
        emittedPageIds.add(page.pageId);
        const isActive = page.pageId === activePage.pageId;
        const itemWrap = el("div", `wb-rail-item-wrap${isSubItem ? " is-subitem" : ""}`);
        const btn = el("button", `wb-rail-item${isActive ? " is-active" : ""}`);
        btn.type = "button";
        btn.setAttribute("data-wb-page", page.pageId);
        btn.setAttribute("aria-current", isActive ? "page" : "false");
        btn.title = page.title;
        btn.appendChild(renderIcon(pageIconName(page), "ui", 16));
        if (page.pageCode) {
          btn.appendChild(el("span", "wb-rail-code wb-tabular", page.pageCode));
        }
        btn.appendChild(el("span", "wb-rail-item-label", page.navLabel ?? page.productArea ?? page.title));
        if (page.attentionCount && page.attentionCount > 0) {
          btn.appendChild(el("span", `wb-badge ${statusClass(page.attentionTone ?? "wait")} wb-tabular wb-rail-count`, String(page.attentionCount)));
        }
        btn.addEventListener("click", () => store.navigatePage(page.pageId));
        itemWrap.appendChild(btn);
        if (isActive && !state.railCollapsed && page.sections.length > 1) {
          const subList = el("div", "wb-rail-sections");
          page.sections.forEach((sec, secIdx) => {
            const secBtn = el("button", `wb-rail-section-link${state.activeSectionId === sec.id ? " is-active" : ""}`);
            secBtn.type = "button";
            secBtn.setAttribute("data-wb-section-link", sec.id);
            const sno = sec.sheetNo ?? String(secIdx + 1).padStart(2, "0");
            secBtn.appendChild(el("span", "wb-rail-sno wb-tabular", sno));
            secBtn.appendChild(el("span", "wb-rail-sec-title", sec.title));
            secBtn.addEventListener("click", () => {
              const targetEl = stage.querySelector(`[data-wb-section="${CSS.escape(sec.id)}"]`);
              if (targetEl) {
                targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
              }
              store.setActiveSection(sec.id);
              store.setMobileRailOpen(false);
            });
            subList.appendChild(secBtn);
          });
          itemWrap.appendChild(subList);
        }
        list.appendChild(itemWrap);
      };
      for (const page of orderedPages) {
        const topicKey = page.topicTitle?.trim();
        if (topicKey && (topicGroups.get(topicKey)?.length ?? 0) > 1) {
          if (!renderedTopicGroups.has(topicKey)) {
            renderedTopicGroups.add(topicKey);
            list.appendChild(el("div", "wb-rail-group-label", topicKey));
            for (const tp of topicGroups.get(topicKey) ?? []) {
              appendPageItem(tp, true);
            }
          }
          continue;
        }
        if ((page.kind === "design" || page.group === "Design") && designPages.length > 1) {
          if (!renderedDesignGroup.done) {
            renderedDesignGroup.done = true;
            const groupLabel = el("div", "wb-rail-group-label", "Design");
            list.appendChild(groupLabel);
            for (const dp of designPages) {
              appendPageItem(dp, true);
            }
          }
          continue;
        }
        appendPageItem(page, false);
      }
      rail.appendChild(list);
    };
    const updateScrollSpyHighlight = () => {
      const activeSec = store.getState().activeSectionId;
      rail.querySelectorAll("[data-wb-section-link]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-wb-section-link") === activeSec);
      });
    };
    const syncStageTargetSelection = (scrollToSelected) => {
      const selectedId = store.getState().selectedTargetId;
      stage.querySelectorAll("[data-wb-target]").forEach((node) => {
        const match = Boolean(selectedId && node.getAttribute("data-wb-target") === selectedId);
        node.classList.toggle("is-selected", match);
        if (match) {
          let cur = node.parentNode;
          while (cur && cur !== stage) {
            const maybeDetails = cur;
            if (maybeDetails.tagName?.toUpperCase() === "DETAILS") {
              maybeDetails.open = true;
            }
            cur = cur.parentNode;
          }
        }
      });
      for (const h of stageHandles) {
        h.setSelectedTarget(selectedId);
      }
      if (scrollToSelected && selectedId) {
        const candidates = Array.from(stage.querySelectorAll(`[data-wb-target="${CSS.escape(selectedId)}"]`));
        const isInsideDiagramSvg = (node) => {
          let cur = node;
          while (cur && cur !== stage) {
            const elNode = cur;
            if (elNode.classList?.contains("wb-diagram-svg") || elNode.tagName?.toUpperCase() === "SVG") {
              return true;
            }
            cur = cur.parentNode;
          }
          return false;
        };
        const found = candidates.find((n) => n.tagName?.toUpperCase() === "SECTION" && n.classList?.contains("wb-sheet")) ?? candidates.find((n) => n.classList?.contains("wb-decision-card")) ?? candidates.find((n) => !isInsideDiagramSvg(n)) ?? candidates[0] ?? null;
        if (found) {
          found.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    };
    const renderStage = (force) => {
      const state = store.getState();
      const rev = store.getActiveRevision();
      const page = store.getActivePage();
      const nextKey = `${rev.revId}::${page.pageId}`;
      const existingBanner = stage.querySelector(".wb-missing-target-banner");
      if (existingBanner)
        existingBanner.remove();
      if (!force && nextKey === renderedStageKey) {
        if (state.missingTargetId) {
          stage.prepend(buildMissingTargetBanner(state.missingTargetId));
        }
        syncStageTargetSelection(false);
        return;
      }
      cleanupStage();
      renderedStageKey = nextKey;
      stage.innerHTML = "";
      stage.setAttribute("data-wb-page", page.pageId);
      if (state.missingTargetId) {
        stage.appendChild(buildMissingTargetBanner(state.missingTargetId));
      }
      const pageFilterBus = createStageFilterBus(page.kind);
      const verificationStale = isRevisionVerificationStale(rev);
      const headSheet = el("section", "wb-sheet wb-sheet-head");
      headSheet.setAttribute("data-wb-title-sheet", page.pageId);
      const tb = el("div", "wb-tb");
      tb.setAttribute("role", "region");
      tb.setAttribute("aria-label", `${page.title} title block`);
      const addTbCell = (field, keyLabel, valNode, extraClass = "") => {
        const cell = el("div", `wb-tb-cell${extraClass ? ` ${extraClass}` : ""}`);
        cell.setAttribute("data-wb-tb-field", field);
        cell.appendChild(el("span", "wb-tb-k", keyLabel));
        if (typeof valNode === "string") {
          cell.appendChild(el("span", "wb-tb-v wb-tabular", valNode));
        } else {
          cell.appendChild(valNode);
        }
        tb.appendChild(cell);
        return cell;
      };
      const h1 = el("h1", "wb-tb-title", page.title);
      addTbCell("title", "TITLE", h1, "wb-tb-title-cell");
      addTbCell("page", "PAGE", page.pageCode || page.kind, "wb-tb-meta-cell");
      addTbCell("status", "STATUS", page.status || "Draft", "wb-tb-meta-cell");
      addTbCell("date", "DATE", (rev.generatedAt || "").slice(0, 10) || "—", "wb-tb-meta-cell");
      addTbCell("commit", "COMMIT", rev.commit || "—", "wb-tb-meta-cell wb-tb-mono");
      addTbCell("rev", "REV", rev.revId, "wb-tb-meta-cell wb-tb-mono");
      headSheet.appendChild(tb);
      if (page.sections.length > 0) {
        const tocNav = el("nav", "wb-toc");
        tocNav.setAttribute("aria-label", "Page contents");
        tocNav.appendChild(el("span", "wb-toc-label", "CONTENTS"));
        const tocList = el("ol", "wb-toc-list");
        page.sections.forEach((sec, secIdx) => {
          const li = el("li", "wb-toc-item");
          const link = el("button", "wb-toc-link");
          link.type = "button";
          link.setAttribute("data-wb-toc-target", sec.id);
          const sno = sec.sheetNo ?? String(secIdx + 1).padStart(2, "0");
          link.appendChild(el("span", "wb-sno wb-tabular", sno));
          link.appendChild(el("span", "wb-toc-title", sec.title));
          link.addEventListener("click", () => {
            const targetEl = stage.querySelector(`[data-wb-section="${CSS.escape(sec.id)}"]`);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
            }
            store.setActiveSection(sec.id);
          });
          li.appendChild(link);
          tocList.appendChild(li);
        });
        tocNav.appendChild(tocList);
        headSheet.appendChild(tocNav);
      }
      if (page.kind === "overview") {
        const goalRow = el("div", "wb-goal-row");
        goalRow.appendChild(el("span", "wb-tb-k wb-goal-k", "GOAL"));
        if (rev.summary.pinnedGoal && rev.summary.pinnedGoal.trim().length > 0) {
          goalRow.appendChild(elRich("span", "wb-goal-text", rev.summary.pinnedGoal));
          if (rev.summary.goalStatus) {
            goalRow.appendChild(renderStatusBadge(rev.summary.goalStatus, rev.summary.goalStatus));
          }
        } else {
          goalRow.appendChild(renderStatusBadge("goal-unrecorded", "wait"));
          goalRow.appendChild(el("span", "wb-goal-warning", "Original Goal was not supplied in this snapshot."));
        }
        headSheet.appendChild(goalRow);
      }
      if (page.summaryStrip && page.summaryStrip.length > 0) {
        headSheet.appendChild(renderSummaryStrip(page.summaryStrip, rev, store, pageFilterBus));
      }
      const tbFoot = el("div", "wb-tb-foot");
      tbFoot.appendChild(renderProvenanceStamp(rev.provenance ?? {
        label: "as-of",
        rev: rev.revId,
        commit: rev.commit,
        date: rev.generatedAt,
        verified: false
      }));
      const pageFbBtn = el("button", "wb-btn wb-btn-ghost wb-page-comment-btn", "Comment on Page");
      pageFbBtn.type = "button";
      pageFbBtn.addEventListener("click", () => {
        rememberFocus();
        store.openFeedbackForTarget(page.pageId, "change", page.title);
      });
      tbFoot.appendChild(pageFbBtn);
      headSheet.appendChild(tbFoot);
      stage.appendChild(headSheet);
      const sectionEls = [];
      page.sections.forEach((sec, secIdx) => {
        const sheetNo = sec.sheetNo ?? String(secIdx + 1).padStart(2, "0");
        const secWrap = el("section", "wb-sheet");
        secWrap.setAttribute("data-wb-section", sec.id);
        secWrap.setAttribute("data-sheet-no", sheetNo);
        if (sec.targetId)
          secWrap.setAttribute("data-wb-target", sec.targetId);
        if (sec.title || sec.sheetNo || sec.caption || sec.decisionRefs && sec.decisionRefs.length > 0) {
          const sh = el("div", "wb-sheet-h");
          const shMain = el("div", "wb-sheet-h-main");
          const shRow = el("div", "wb-sheet-h-row");
          shRow.appendChild(el("span", "wb-sno wb-tabular", sheetNo));
          if (sec.title) {
            shRow.appendChild(el("h2", "wb-sheet-title", sec.title));
          }
          shMain.appendChild(shRow);
          if (sec.caption) {
            const staleVerificationFigCap = verificationStale && sec.kind === "figure" && (page.kind === "verification" || page.kind === "results" && sec.diagram.chartKind === "pipeline" || referencesVerificationData(rev, {
              id: sec.id,
              label: sec.title,
              summary: sec.caption,
              pageId: page.pageId,
              targetId: sec.targetId
            }));
            if (staleVerificationFigCap) {
              const capEl = el("p", "wb-cap wb-status-stop", "stale-needs-rerun — verification receipts do not match active commit; rerun required.");
              capEl.setAttribute("data-wb-stale", "true");
              shMain.appendChild(capEl);
            } else {
              shMain.appendChild(elRich("p", "wb-cap", sec.caption));
            }
          }
          if (sec.decisionRefs && sec.decisionRefs.length > 0) {
            const refsRow = el("div", "wb-decision-ref-row wb-sheet-decision-refs");
            for (const ref of sec.decisionRefs) {
              const st = (ref.status ?? "open").toLowerCase();
              const stateCls = st === "locked" || st === "accepted" ? "is-locked" : st === "overturned" ? "is-overturned" : "is-open";
              const chip = el("button", `wb-decision-ref-chip ${stateCls} ${statusClass(ref.status)}`);
              chip.type = "button";
              chip.setAttribute("data-wb-decision-ref", ref.targetId);
              chip.appendChild(el("span", "wb-decision-ref-code", ref.code));
              const glyphEl = el("span", "wb-decision-ref-glyph", statusGlyph(ref.status));
              glyphEl.setAttribute("aria-hidden", "true");
              chip.appendChild(glyphEl);
              chip.appendChild(el("span", "wb-decision-ref-label", `· ${ref.label} ↗`));
              chip.addEventListener("click", () => {
                rememberFocus();
                store.selectTarget(ref.targetId);
              });
              refsRow.appendChild(chip);
            }
            shMain.appendChild(refsRow);
          }
          sh.appendChild(shMain);
          if (sec.targetId) {
            const btn = el("button", "wb-btn wb-btn-ghost wb-sheet-inspect", "Inspect");
            btn.type = "button";
            btn.addEventListener("click", () => store.selectTarget(sec.targetId));
            sh.appendChild(btn);
          }
          secWrap.appendChild(sh);
        }
        if (sec.summaryStrip && sec.summaryStrip.length > 0) {
          secWrap.appendChild(renderSummaryStrip(sec.summaryStrip, rev, store, pageFilterBus));
        }
        const sheetHasHeaderTitle = Boolean(sec.title && sec.title.trim().length > 0);
        const sheetHasInspect = Boolean(sec.targetId);
        const sheetBody = el("div", "wb-sheet-body");
        switch (sec.kind) {
          case "overview-summary":
            sheetBody.appendChild(renderOverviewSummary(rev, store, { sectionTitle: sec.title }));
            break;
          case "sheet-index":
            sheetBody.appendChild(renderSheetIndex(sec.index, sec.groups, rev, store));
            break;
          case "figure": {
            const effectiveDiagram = sanitizeDiagramForStaleVerification(sec.diagram, page, rev);
            const handle = createInteractiveFigureStage(effectiveDiagram, {
              selectedTargetId: state.selectedTargetId,
              hideTitle: sheetHasHeaderTitle,
              onSelectTarget: (tid) => {
                rememberFocus();
                store.selectTarget(tid);
              }
            });
            stageHandles.push(handle);
            sheetBody.appendChild(handle.element);
            break;
          }
          case "decision-gate":
            sheetBody.appendChild(renderDecisionGateCard(sec.gate, store, { hasSheetInspect: sheetHasInspect }));
            break;
          case "parity":
            sheetBody.appendChild(renderSpecCodeParityPanel(sec.parity, store, {
              hideTitle: sheetHasHeaderTitle,
              hasSheetInspect: sheetHasInspect
            }));
            break;
          case "specimen-grid":
            sheetBody.appendChild(renderAssetSpecimenGrid(sec.grid, store, { hideTitle: sheetHasHeaderTitle }));
            break;
          case "task-graph": {
            const handle = renderTaskCoverageGraph(sec.graph, page, store, sec.title);
            stageHandles.push(handle);
            sheetBody.appendChild(handle.element);
            break;
          }
          case "ledger":
            sheetBody.appendChild(renderEvidenceLedgerTable(sec.ledger, rev, store, pageFilterBus, sec.id, {
              hideTitle: sheetHasHeaderTitle
            }));
            break;
          case "ontology-table":
            sheetBody.appendChild(renderOntologyTable(sec.rows, store));
            break;
          case "review-verdicts":
            sheetBody.appendChild(renderReviewVerdicts(sec.verdicts, rev, store, sec.subjectCommit));
            break;
          case "prose":
            sheetBody.appendChild(renderProseSection(sec.blocks, store));
            break;
          case "codebase-structure":
            if (sec.codebaseStructure) {
              sheetBody.appendChild(renderCodebaseStructure(sec.codebaseStructure, store, {
                hideTitle: sheetHasHeaderTitle
              }));
            }
            break;
        }
        secWrap.appendChild(sheetBody);
        stage.appendChild(secWrap);
        sectionEls.push(secWrap);
      });
      if (state.activeSectionId) {
        const targetSec = stage.querySelector(`[data-wb-section="${CSS.escape(state.activeSectionId)}"]`);
        if (targetSec) {
          targetSec.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
      if (typeof IntersectionObserver !== "undefined" && sectionEls.length > 0) {
        const visible = new Map;
        scrollObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            const id = entry.target.getAttribute("data-wb-section");
            if (!id)
              continue;
            if (entry.isIntersecting)
              visible.set(id, entry.intersectionRatio);
            else
              visible.delete(id);
          }
          let bestId = null;
          let bestRatio = -1;
          for (const [id, ratio] of visible.entries()) {
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestId = id;
            }
          }
          if (bestId)
            store.setActiveSection(bestId);
        }, { rootMargin: "-64px 0px -55% 0px", threshold: [0, 0.25, 0.5, 1] });
        for (const elSec of sectionEls)
          scrollObserver.observe(elSec);
      }
      syncStageTargetSelection(true);
    };
    const buildMissingTargetBanner = (missingId) => {
      const banner = el("div", "wb-card wb-missing-target-banner wb-status-wait");
      banner.setAttribute("role", "status");
      const msg = el("div", "wb-missing-target-msg");
      msg.appendChild(el("strong", "", `Target "${missingId}" not found in ${store.getState().activeRevId}. `));
      msg.appendChild(document.createTextNode("It may have been renamed or removed across revisions. Check Feedback history for preserved comments."));
      const acts = el("div", "wb-missing-target-actions");
      const openDispBtn = el("button", "wb-btn wb-btn-primary", "Open feedback history");
      openDispBtn.type = "button";
      openDispBtn.addEventListener("click", () => {
        store.openFeedback(undefined, "dispositions");
      });
      const dismissBtn = el("button", "wb-btn wb-btn-ghost", "Dismiss");
      dismissBtn.type = "button";
      dismissBtn.addEventListener("click", () => store.clearMissingTarget());
      acts.append(openDispBtn, dismissBtn);
      banner.append(msg, acts);
      return banner;
    };
    const renderInspector = () => {
      const state = store.getState();
      const rev = store.getActiveRevision();
      const target = store.getTarget(state.selectedTargetId);
      inspector.hidden = !state.inspectorOpen;
      renderInspectorContent(inspector, target, rev, store, () => {
        store.setInspectorOpen(false);
        restoreFocus();
      });
    };
    const renderFeedback = () => {
      const state = store.getState();
      feedback.hidden = !state.feedbackOpen;
      if (state.feedbackOpen) {
        renderFeedbackDrawer(feedback, store, () => {
          store.setFeedbackOpen(false);
          restoreFocus();
        });
      }
    };
    let searchSelectedIndex = 0;
    const renderSearchModal = () => {
      const state = store.getState();
      modal.hidden = !state.searchOpen;
      modal.innerHTML = "";
      if (!state.searchOpen)
        return;
      const backdrop = el("div", "wb-modal-backdrop");
      backdrop.addEventListener("click", () => {
        store.setSearchOpen(false);
        restoreFocus();
      });
      const dialog = el("div", "wb-modal-dialog");
      const inputRow = el("div", "wb-modal-search-row");
      inputRow.appendChild(renderIcon("search", "ui", 16));
      const input = document.createElement("input");
      input.type = "search";
      input.className = "wb-modal-input";
      input.placeholder = "Jump to page, targetId, decision gate, task, check, or issue…";
      input.setAttribute("aria-label", "Search workbench targets and pages");
      inputRow.appendChild(input);
      inputRow.appendChild(el("kbd", "wb-kbd", "Esc"));
      const resultsList = el("ul", "wb-modal-results");
      resultsList.setAttribute("role", "listbox");
      const allEntries = store.getSearchIndex();
      let currentMatches = allEntries.slice(0, 14);
      searchSelectedIndex = 0;
      const activateEntry = (entry) => {
        store.setSearchOpen(false);
        if (entry.targetId) {
          store.selectTarget(entry.targetId, true);
        } else {
          store.navigatePage(entry.pageId);
        }
      };
      const renderMatches = () => {
        resultsList.innerHTML = "";
        if (currentMatches.length === 0) {
          resultsList.appendChild(el("li", "wb-empty-note", "No matching targets or pages."));
          return;
        }
        currentMatches.forEach((entry, idx) => {
          const li = el("li", `wb-modal-result${idx === searchSelectedIndex ? " is-active" : ""}`);
          li.setAttribute("role", "option");
          li.setAttribute("aria-selected", String(idx === searchSelectedIndex));
          const main = el("div", "wb-modal-result-main");
          main.appendChild(el("strong", "", entry.title));
          main.appendChild(el("span", "wb-modal-result-sub", entry.subtitle));
          const right = el("div", "wb-modal-result-right");
          right.appendChild(el("span", "wb-chip", entry.kind));
          if (entry.status) {
            right.appendChild(el("span", `wb-badge ${statusClass(entry.status)}`, entry.status));
          }
          li.append(main, right);
          li.addEventListener("mouseenter", () => {
            searchSelectedIndex = idx;
            renderMatches();
          });
          li.addEventListener("click", () => activateEntry(entry));
          resultsList.appendChild(li);
        });
      };
      input.addEventListener("input", () => {
        const q = input.value.trim().toLowerCase();
        currentMatches = q ? allEntries.filter((e) => e.keywords.includes(q)).slice(0, 20) : allEntries.slice(0, 14);
        searchSelectedIndex = 0;
        renderMatches();
      });
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          if (currentMatches.length > 0) {
            searchSelectedIndex = (searchSelectedIndex + 1) % currentMatches.length;
            renderMatches();
          }
        } else if (ev.key === "ArrowUp") {
          ev.preventDefault();
          if (currentMatches.length > 0) {
            searchSelectedIndex = (searchSelectedIndex - 1 + currentMatches.length) % currentMatches.length;
            renderMatches();
          }
        } else if (ev.key === "Enter") {
          ev.preventDefault();
          const chosen = currentMatches[searchSelectedIndex];
          if (chosen)
            activateEntry(chosen);
        }
      });
      dialog.append(inputRow, resultsList);
      modal.append(backdrop, dialog);
      renderMatches();
      requestAnimationFrame(() => input.focus());
    };
    const handleKeydown = (ev) => {
      const state = store.getState();
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        if (state.searchOpen) {
          store.setSearchOpen(false);
          restoreFocus();
        } else {
          rememberFocus();
          store.setSearchOpen(true);
        }
        return;
      }
      if (ev.key === "/" && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !isTypingTarget(ev.target)) {
        ev.preventDefault();
        rememberFocus();
        store.setSearchOpen(true);
        return;
      }
      if (ev.key === "[" && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !isTypingTarget(ev.target)) {
        ev.preventDefault();
        store.toggleRailCollapsed();
        return;
      }
      if (ev.key === "Escape") {
        if (state.searchOpen) {
          ev.preventDefault();
          store.setSearchOpen(false);
          restoreFocus();
        } else if (state.feedbackOpen) {
          ev.preventDefault();
          store.setFeedbackOpen(false);
          restoreFocus();
        } else if (state.inspectorOpen) {
          ev.preventDefault();
          store.setInspectorOpen(false);
          restoreFocus();
        } else if (state.mobileRailOpen) {
          ev.preventDefault();
          store.setMobileRailOpen(false);
          restoreFocus();
        }
      }
    };
    window.addEventListener("keydown", handleKeydown);
    const unsubscribe = store.subscribe((_state, changed) => {
      if (changed.has("rev") || changed.has("page") || changed.has("theme") || changed.has("drafts") || changed.has("feedback") || changed.has("rail")) {
        renderTopbar();
      }
      if (changed.has("rev") || changed.has("page") || changed.has("rail")) {
        renderRail();
      } else if (changed.has("scrollspy")) {
        updateScrollSpyHighlight();
      }
      if (changed.has("rev") || changed.has("page")) {
        renderStage(changed.has("rev"));
      } else if (changed.has("target")) {
        renderStage(false);
        syncStageTargetSelection(true);
      }
      if (changed.has("rev") || changed.has("target") || changed.has("inspector")) {
        renderInspector();
      }
      if (changed.has("rev") || changed.has("feedback") || changed.has("drafts")) {
        renderFeedback();
      }
      if (changed.has("search")) {
        renderSearchModal();
      }
    });
    renderTopbar();
    renderRail();
    renderStage(true);
    renderInspector();
    renderFeedback();
    const mounted = {
      store,
      destroy() {
        cleanupStage();
        unsubscribe();
        window.removeEventListener("keydown", handleKeydown);
        store.destroy();
      }
    };
    activeInstance = mounted;
    return mounted;
  }
  function bootFromDocument() {
    const dataEl = document.getElementById("wb-snapshot-data");
    if (!dataEl)
      return null;
    const raw = dataEl.textContent?.trim();
    if (!raw)
      return null;
    try {
      const parsed = JSON.parse(raw);
      const host = document.querySelector(".wb-shell");
      return mountWorkbench(parsed, host ?? undefined);
    } catch (err) {
      const errBanner = el("div", "wb-card wb-status-stop");
      errBanner.style.margin = "24px";
      errBanner.style.padding = "16px";
      errBanner.textContent = `Workbench failed to parse #wb-snapshot-data JSON: ${err instanceof Error ? err.message : String(err)}`;
      document.body.prepend(errBanner);
      return null;
    }
  }
  if (typeof window !== "undefined") {
    window.WorkbenchEngine = {
      mount: mountWorkbench,
      bootFromDocument,
      getInstance: () => activeInstance,
      exportFeedbackMarkdown: () => activeInstance ? formatFeedbackMarkdown(activeInstance.store, activeInstance.store.getState().drafts) : "",
      exportFeedbackJson: () => activeInstance ? buildFeedbackJsonPayload(activeInstance.store, activeInstance.store.getState().drafts) : null
    };
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
          bootFromDocument();
        });
      } else {
        bootFromDocument();
      }
    }
  }
})();
