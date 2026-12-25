/**
 * Workbench Shell Runtime Entry Point.
 *
 * Mounts the persistent Workbench Shell (Utility Bar, Fixed Navigation Rail,
 * Stage, Docked Inspector Drawer, Feedback Drawer, Cmd+K Search Modal),
 * manages deep hash routing, scroll-spy, keyboard navigation, and focus recovery.
 */

import {
  createStageFilterBus,
  el,
  elRich,
  isRevisionVerificationStale,
  referencesVerificationData,
  renderAssetSpecimenGrid,
  renderCodebaseStructure,
  renderDecisionGateCard,
  renderEvidenceLedgerTable,
  renderIcon,
  renderInspectorContent,
  renderOntologyTable,
  renderOverviewSummary,
  renderProseSection,
  renderProvenanceStamp,
  renderReviewVerdicts,
  renderSheetIndex,
  renderSpecCodeParityPanel,
  renderStatusBadge,
  renderSummaryStrip,
  renderTaskCoverageGraph,
  sanitizeDiagramForStaleVerification,
  statusGlyph,
  type TaskGraphHandle,
} from "./components";
import {
  buildFeedbackJsonPayload,
  formatFeedbackMarkdown,
  renderFeedbackDrawer,
} from "./feedback";
import { statusClass, WorkbenchStore } from "./state";
import { createInteractiveFigureStage, type FigureStageHandle } from "./svg-diagram";
import type { PageData, SearchEntry, SnapshotData } from "./types";

interface MountedShell {
  store: WorkbenchStore;
  destroy: () => void;
}

declare global {
  interface Window {
    WorkbenchEngine?: {
      mount: (snapshot: SnapshotData, container?: HTMLElement) => MountedShell;
      bootFromDocument: () => MountedShell | null;
      getInstance: () => MountedShell | null;
      exportFeedbackMarkdown: () => string;
      exportFeedbackJson: () => ReturnType<typeof buildFeedbackJsonPayload> | null;
    };
  }
}

let activeInstance: MountedShell | null = null;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function pageIconName(page: PageData): string {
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

export function mountWorkbench(
  snapshot: SnapshotData,
  hostElement?: HTMLElement
): MountedShell {
  if (activeInstance) {
    activeInstance.destroy();
    activeInstance = null;
  }

  const store = new WorkbenchStore(snapshot);

  const shell =
    hostElement ??
    (document.querySelector(".wb-shell") as HTMLElement | null) ??
    (() => {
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

  let lastFocusBeforeDrawer: HTMLElement | null = null;
  let stageHandles: Array<FigureStageHandle | TaskGraphHandle> = [];
  let scrollObserver: IntersectionObserver | null = null;
  let renderedStageKey = "";

  const rememberFocus = (): void => {
    if (document.activeElement instanceof HTMLElement) {
      lastFocusBeforeDrawer = document.activeElement;
    }
  };

  const restoreFocus = (): void => {
    if (lastFocusBeforeDrawer && document.contains(lastFocusBeforeDrawer)) {
      lastFocusBeforeDrawer.focus();
    } else {
      stage.focus();
    }
    lastFocusBeforeDrawer = null;
  };

  const cleanupStage = (): void => {
    for (const h of stageHandles) h.destroy();
    stageHandles = [];
    if (scrollObserver) {
      scrollObserver.disconnect();
      scrollObserver = null;
    }
  };

  /* ── Utility Bar ──────────────────────────────────────────────────────── */

  const renderTopbar = (): void => {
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
        const btn = el(
          "button",
          `wb-btn wb-rev-btn${active ? " is-active wb-btn-primary" : " wb-btn-ghost"}`,
          r.revId
        );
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

    const themeLabel =
      state.themePreference === "system"
        ? `System (${state.resolvedTheme})`
        : state.themePreference === "dark"
          ? "Dark"
          : "Light";
    const themeBtn = el("button", "wb-btn wb-btn-ghost wb-theme-btn");
    themeBtn.type = "button";
    themeBtn.title = `Theme: ${themeLabel} (click to cycle Light / Dark / System)`;
    themeBtn.setAttribute("aria-label", `Theme: ${themeLabel}`);
    themeBtn.appendChild(
      renderIcon(state.resolvedTheme === "dark" ? "moon" : "sun", "ui", 15)
    );
    themeBtn.appendChild(el("span", "wb-theme-label", themeLabel));
    themeBtn.addEventListener("click", () => store.cycleThemePreference());

    const fbBtn = el(
      "button",
      `wb-btn ${state.feedbackOpen ? "wb-btn-primary" : "wb-btn-ghost"} wb-feedback-trigger`
    );
    fbBtn.type = "button";
    const unsentCount = state.drafts.filter((d) => d.state === "draft").length;
    const totalDrafts = state.drafts.length;
    const fbAriaLabel =
      unsentCount > 0
        ? `Open feedback drawer (${unsentCount} unsent ${unsentCount === 1 ? "draft" : "drafts"})`
        : "Open feedback drawer";
    fbBtn.setAttribute("aria-label", fbAriaLabel);
    fbBtn.title = fbAriaLabel;
    fbBtn.appendChild(renderIcon("comment", "ui", 15));
    fbBtn.appendChild(el("span", "", "Feedback"));
    if (totalDrafts > 0) {
      fbBtn.appendChild(
        el(
          "span",
          `wb-badge ${unsentCount > 0 ? "wb-status-wait" : "wb-status-ok"} wb-tabular`,
          String(totalDrafts)
        )
      );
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

  /* ── Fixed Navigation Rail ────────────────────────────────────────────── */

  const renderRail = (): void => {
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

    const kindRank = (p: PageData): number => {
      if (p.kind === "overview") return 0;
      if (p.kind === "topic") return 1;
      if (p.kind === "design" || p.group === "Design") return 2;
      if (p.kind === "discussion") return 3;
      if (p.kind === "plan") return 4;
      if (p.kind === "results") return 5;
      if (p.kind === "verification") return 6;
      return 7;
    };
    const orderedPages = rev.pages
      .map((p, idx) => ({ p, idx, rank: kindRank(p) }))
      .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx))
      .map((item) => item.p);

    const topicGroups = new Map<string, PageData[]>();
    for (const p of orderedPages) {
      if (p.topicTitle && p.topicTitle.trim()) {
        const key = p.topicTitle.trim();
        const grp = topicGroups.get(key) ?? [];
        grp.push(p);
        topicGroups.set(key, grp);
      }
    }
    const topicGroupedPageIds = new Set<string>();
    for (const grp of topicGroups.values()) {
      if (grp.length > 1) {
        for (const tp of grp) topicGroupedPageIds.add(tp.pageId);
      }
    }
    const designPages = orderedPages.filter(
      (p) => !topicGroupedPageIds.has(p.pageId) && (p.kind === "design" || p.group === "Design")
    );
    const renderedDesignGroup = { done: false };
    const renderedTopicGroups = new Set<string>();
    const emittedPageIds = new Set<string>();

    const appendPageItem = (page: PageData, isSubItem = false): void => {
      if (emittedPageIds.has(page.pageId)) return;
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
      btn.appendChild(
        el("span", "wb-rail-item-label", page.navLabel ?? page.productArea ?? page.title)
      );

      if (page.attentionCount && page.attentionCount > 0) {
        btn.appendChild(
          el(
            "span",
            `wb-badge ${statusClass(page.attentionTone ?? "wait")} wb-tabular wb-rail-count`,
            String(page.attentionCount)
          )
        );
      }

      btn.addEventListener("click", () => store.navigatePage(page.pageId));
      itemWrap.appendChild(btn);

      // Live scroll-spy section list under the active page
      if (isActive && !state.railCollapsed && page.sections.length > 1) {
        const subList = el("div", "wb-rail-sections");
        page.sections.forEach((sec, secIdx) => {
          const secBtn = el(
            "button",
            `wb-rail-section-link${state.activeSectionId === sec.id ? " is-active" : ""}`
          );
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

  const updateScrollSpyHighlight = (): void => {
    const activeSec = store.getState().activeSectionId;
    rail.querySelectorAll<HTMLElement>("[data-wb-section-link]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-wb-section-link") === activeSec);
    });
  };

  /* ── Stage Rendering ──────────────────────────────────────────────────── */

  const syncStageTargetSelection = (scrollToSelected: boolean): void => {
    const selectedId = store.getState().selectedTargetId;
    stage.querySelectorAll<HTMLElement>("[data-wb-target]").forEach((node) => {
      const match = Boolean(selectedId && node.getAttribute("data-wb-target") === selectedId);
      node.classList.toggle("is-selected", match);
      if (match) {
        let cur: Node | null = node.parentNode;
        while (cur && cur !== stage) {
          const maybeDetails = cur as Partial<HTMLDetailsElement>;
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
      const candidates = Array.from(
        stage.querySelectorAll<HTMLElement>(`[data-wb-target="${CSS.escape(selectedId)}"]`)
      );
      const isInsideDiagramSvg = (node: HTMLElement): boolean => {
        let cur: Node | null = node;
        while (cur && cur !== stage) {
          const elNode = cur as Partial<HTMLElement>;
          if (
            elNode.classList?.contains("wb-diagram-svg") ||
            elNode.tagName?.toUpperCase() === "SVG"
          ) {
            return true;
          }
          cur = cur.parentNode;
        }
        return false;
      };
      const found =
        candidates.find(
          (n) => n.tagName?.toUpperCase() === "SECTION" && n.classList?.contains("wb-sheet")
        ) ??
        candidates.find((n) => n.classList?.contains("wb-decision-card")) ??
        candidates.find((n) => !isInsideDiagramSvg(n)) ??
        candidates[0] ??
        null;
      if (found) {
        found.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const renderStage = (force: boolean): void => {
    const state = store.getState();
    const rev = store.getActiveRevision();
    const page = store.getActivePage();
    const nextKey = `${rev.revId}::${page.pageId}`;

    // Update or mount missing-target recovery banner even if page didn't change
    const existingBanner = stage.querySelector(".wb-missing-target-banner");
    if (existingBanner) existingBanner.remove();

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

    // Page-scoped filter bus routing Summary Strip clicks -> intended Register (never clobbering sibling registers)
    const pageFilterBus = createStageFilterBus(page.kind);
    const verificationStale = isRevisionVerificationStale(rev);

    // Opening Drafting Sheet: Ruled Architectural Title Block (.wb-tb) + CONTENTS (.wb-toc) + GOAL + Summary Strip + Provenance
    const headSheet = el("section", "wb-sheet wb-sheet-head");
    headSheet.setAttribute("data-wb-title-sheet", page.pageId);

    const tb = el("div", "wb-tb");
    tb.setAttribute("role", "region");
    tb.setAttribute("aria-label", `${page.title} title block`);

    const addTbCell = (
      field: string,
      keyLabel: string,
      valNode: HTMLElement | string,
      extraClass = ""
    ): HTMLElement => {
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

    // Compact horizontal CONTENTS list (.wb-toc)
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

    // Optional 1-line GOAL row on overview page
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
        goalRow.appendChild(
          el(
            "span",
            "wb-goal-warning",
            "Original Goal was not supplied in this snapshot."
          )
        );
      }
      headSheet.appendChild(goalRow);
    }

    // Optional 4-cluster monochrome Summary Strip (.wb-strip) inside opening sheet
    if (page.summaryStrip && page.summaryStrip.length > 0) {
      headSheet.appendChild(renderSummaryStrip(page.summaryStrip, rev, store, pageFilterBus));
    }

    // Attribution line (honest provenance) + subtle monochrome "Comment on Page" button
    const tbFoot = el("div", "wb-tb-foot");
    tbFoot.appendChild(
      renderProvenanceStamp(
        rev.provenance ?? {
          label: "as-of",
          rev: rev.revId,
          commit: rev.commit,
          date: rev.generatedAt,
          verified: false,
        }
      )
    );
    const pageFbBtn = el("button", "wb-btn wb-btn-ghost wb-page-comment-btn", "Comment on Page");
    pageFbBtn.type = "button";
    pageFbBtn.addEventListener("click", () => {
      rememberFocus();
      store.openFeedbackForTarget(page.pageId, "change", page.title);
    });
    tbFoot.appendChild(pageFbBtn);
    headSheet.appendChild(tbFoot);

    stage.appendChild(headSheet);

    // Render Un-nested Numbered Drafting Sheets (.wb-sheet)
    const sectionEls: HTMLElement[] = [];
    page.sections.forEach((sec, secIdx) => {
      const sheetNo = sec.sheetNo ?? String(secIdx + 1).padStart(2, "0");
      const secWrap = el("section", "wb-sheet");
      secWrap.setAttribute("data-wb-section", sec.id);
      secWrap.setAttribute("data-sheet-no", sheetNo);
      if (sec.targetId) secWrap.setAttribute("data-wb-target", sec.targetId);

      if (
        sec.title ||
        sec.sheetNo ||
        sec.caption ||
        (sec.decisionRefs && sec.decisionRefs.length > 0)
      ) {
        const sh = el("div", "wb-sheet-h");
        const shMain = el("div", "wb-sheet-h-main");
        const shRow = el("div", "wb-sheet-h-row");
        shRow.appendChild(el("span", "wb-sno wb-tabular", sheetNo));
        if (sec.title) {
          shRow.appendChild(el("h2", "wb-sheet-title", sec.title));
        }
        shMain.appendChild(shRow);
        if (sec.caption) {
          const staleVerificationFigCap =
            verificationStale &&
            sec.kind === "figure" &&
            (page.kind === "verification" ||
              (page.kind === "results" && sec.diagram.chartKind === "pipeline") ||
              referencesVerificationData(rev, {
                id: sec.id,
                label: sec.title,
                summary: sec.caption,
                pageId: page.pageId,
                targetId: sec.targetId,
              }));
          if (staleVerificationFigCap) {
            const capEl = el(
              "p",
              "wb-cap wb-status-stop",
              "stale-needs-rerun — verification receipts do not match active commit; rerun required."
            );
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
            const stateCls =
              st === "locked" || st === "accepted"
                ? "is-locked"
                : st === "overturned"
                  ? "is-overturned"
                  : "is-open";
            const chip = el(
              "button",
              `wb-decision-ref-chip ${stateCls} ${statusClass(ref.status)}`
            );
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
          btn.addEventListener("click", () => store.selectTarget(sec.targetId!));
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
          sheetBody.appendChild(
            renderOverviewSummary(rev, store, { sectionTitle: sec.title })
          );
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
            },
          });
          stageHandles.push(handle);
          sheetBody.appendChild(handle.element);
          break;
        }
        case "decision-gate":
          sheetBody.appendChild(
            renderDecisionGateCard(sec.gate, store, { hasSheetInspect: sheetHasInspect })
          );
          break;
        case "parity":
          sheetBody.appendChild(
            renderSpecCodeParityPanel(sec.parity, store, {
              hideTitle: sheetHasHeaderTitle,
              hasSheetInspect: sheetHasInspect,
            })
          );
          break;
        case "specimen-grid":
          sheetBody.appendChild(
            renderAssetSpecimenGrid(sec.grid, store, { hideTitle: sheetHasHeaderTitle })
          );
          break;
        case "task-graph": {
          const handle = renderTaskCoverageGraph(sec.graph, page, store, sec.title);
          stageHandles.push(handle);
          sheetBody.appendChild(handle.element);
          break;
        }
        case "ledger":
          sheetBody.appendChild(
            renderEvidenceLedgerTable(sec.ledger, rev, store, pageFilterBus, sec.id, {
              hideTitle: sheetHasHeaderTitle,
            })
          );
          break;
        case "ontology-table":
          sheetBody.appendChild(renderOntologyTable(sec.rows, store));
          break;
        case "review-verdicts":
          sheetBody.appendChild(
            renderReviewVerdicts(sec.verdicts, rev, store, sec.subjectCommit)
          );
          break;
        case "prose":
          sheetBody.appendChild(renderProseSection(sec.blocks, store));
          break;
        case "codebase-structure":
          if (sec.codebaseStructure) {
            sheetBody.appendChild(
              renderCodebaseStructure(sec.codebaseStructure, store, {
                hideTitle: sheetHasHeaderTitle,
              })
            );
          }
          break;
      }

      secWrap.appendChild(sheetBody);
      stage.appendChild(secWrap);
      sectionEls.push(secWrap);
    });

    // Scroll cleanly to requested section when navigated from Sheet Index
    if (state.activeSectionId) {
      const targetSec = stage.querySelector<HTMLElement>(
        `[data-wb-section="${CSS.escape(state.activeSectionId)}"]`
      );
      if (targetSec) {
        targetSec.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    // Live scroll-spy via IntersectionObserver
    if (typeof IntersectionObserver !== "undefined" && sectionEls.length > 0) {
      const visible = new Map<string, number>();
      scrollObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const id = entry.target.getAttribute("data-wb-section");
            if (!id) continue;
            if (entry.isIntersecting) visible.set(id, entry.intersectionRatio);
            else visible.delete(id);
          }
          let bestId: string | null = null;
          let bestRatio = -1;
          for (const [id, ratio] of visible.entries()) {
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestId = id;
            }
          }
          if (bestId) store.setActiveSection(bestId);
        },
        { rootMargin: "-64px 0px -55% 0px", threshold: [0, 0.25, 0.5, 1] }
      );
      for (const elSec of sectionEls) scrollObserver.observe(elSec);
    }

    syncStageTargetSelection(true);
  };

  const buildMissingTargetBanner = (missingId: string): HTMLElement => {
    const banner = el("div", "wb-card wb-missing-target-banner wb-status-wait");
    banner.setAttribute("role", "status");
    const msg = el("div", "wb-missing-target-msg");
    msg.appendChild(el("strong", "", `Target "${missingId}" not found in ${store.getState().activeRevId}. `));
    msg.appendChild(
      document.createTextNode(
        "It may have been renamed or removed across revisions. Check Feedback history for preserved comments."
      )
    );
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

  /* ── Inspector & Feedback Drawers ─────────────────────────────────────── */

  const renderInspector = (): void => {
    const state = store.getState();
    const rev = store.getActiveRevision();
    const target = store.getTarget(state.selectedTargetId);
    inspector.hidden = !state.inspectorOpen;
    renderInspectorContent(inspector, target, rev, store, () => {
      store.setInspectorOpen(false);
      restoreFocus();
    });
  };

  const renderFeedback = (): void => {
    const state = store.getState();
    feedback.hidden = !state.feedbackOpen;
    if (state.feedbackOpen) {
      renderFeedbackDrawer(feedback, store, () => {
        store.setFeedbackOpen(false);
        restoreFocus();
      });
    }
  };

  /* ── Cmd+K / `/` Search Palette Modal ─────────────────────────────────── */

  let searchSelectedIndex = 0;

  const renderSearchModal = (): void => {
    const state = store.getState();
    modal.hidden = !state.searchOpen;
    modal.innerHTML = "";
    if (!state.searchOpen) return;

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
    let currentMatches: SearchEntry[] = allEntries.slice(0, 14);
    searchSelectedIndex = 0;

    const activateEntry = (entry: SearchEntry): void => {
      store.setSearchOpen(false);
      if (entry.targetId) {
        store.selectTarget(entry.targetId, true);
      } else {
        store.navigatePage(entry.pageId);
      }
    };

    const renderMatches = (): void => {
      resultsList.innerHTML = "";
      if (currentMatches.length === 0) {
        resultsList.appendChild(el("li", "wb-empty-note", "No matching targets or pages."));
        return;
      }
      currentMatches.forEach((entry, idx) => {
        const li = el(
          "li",
          `wb-modal-result${idx === searchSelectedIndex ? " is-active" : ""}`
        );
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
      currentMatches = q
        ? allEntries.filter((e) => e.keywords.includes(q)).slice(0, 20)
        : allEntries.slice(0, 14);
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
          searchSelectedIndex =
            (searchSelectedIndex - 1 + currentMatches.length) % currentMatches.length;
          renderMatches();
        }
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        const chosen = currentMatches[searchSelectedIndex];
        if (chosen) activateEntry(chosen);
      }
    });

    dialog.append(inputRow, resultsList);
    modal.append(backdrop, dialog);
    renderMatches();
    requestAnimationFrame(() => input.focus());
  };

  /* ── Global Keyboard Shortcuts ────────────────────────────────────────── */

  const handleKeydown = (ev: KeyboardEvent): void => {
    const state = store.getState();

    // Cmd+K / Ctrl+K or `/` opens search palette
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

  /* ── Store Subscriptions ──────────────────────────────────────────────── */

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

  // Initial render
  renderTopbar();
  renderRail();
  renderStage(true);
  renderInspector();
  renderFeedback();

  const mounted: MountedShell = {
    store,
    destroy() {
      cleanupStage();
      unsubscribe();
      window.removeEventListener("keydown", handleKeydown);
      store.destroy();
    },
  };
  activeInstance = mounted;
  return mounted;
}

export function bootFromDocument(): MountedShell | null {
  const dataEl = document.getElementById("wb-snapshot-data");
  if (!dataEl) return null;
  const raw = dataEl.textContent?.trim();
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as SnapshotData;
    const host = document.querySelector(".wb-shell") as HTMLElement | null;
    return mountWorkbench(parsed, host ?? undefined);
  } catch (err) {
    const errBanner = el("div", "wb-card wb-status-stop");
    errBanner.style.margin = "24px";
    errBanner.style.padding = "16px";
    errBanner.textContent = `Workbench failed to parse #wb-snapshot-data JSON: ${
      err instanceof Error ? err.message : String(err)
    }`;
    document.body.prepend(errBanner);
    return null;
  }
}

if (typeof window !== "undefined") {
  window.WorkbenchEngine = {
    mount: mountWorkbench,
    bootFromDocument,
    getInstance: () => activeInstance,
    exportFeedbackMarkdown: () =>
      activeInstance
        ? formatFeedbackMarkdown(activeInstance.store, activeInstance.store.getState().drafts)
        : "",
    exportFeedbackJson: () =>
      activeInstance
        ? buildFeedbackJsonPayload(activeInstance.store, activeInstance.store.getState().drafts)
        : null,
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
