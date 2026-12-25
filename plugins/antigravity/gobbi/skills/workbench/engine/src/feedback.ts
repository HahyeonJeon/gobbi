/**
 * Feedback Drawer & Round-Trip Reconciliation Controller.
 *
 * - Reload-safe localStorage drafts keyed by `gobbi-wb:<sessionId>:<topicId>:<revId>`
 * - Intent selector (`change | clarify | approve-candidate | harvest-gap`)
 * - Deterministic Markdown + JSON export with Clipboard copy, visible selectable
 *   `<textarea>` fallback for `file://`, and `.json` file download
 * - Reconciled Dispositions tab (`copied | received | resolved | deferred`)
 *   preserving prior comments with `re-anchor-needed` if a target moved/disappeared
 */

import { el, formatSourceAnchor } from "./components";
import { statusClass, type WorkbenchStore } from "./state";
import type { FeedbackDraft, FeedbackIntent, RevisionData } from "./types";

const INTENTS: Array<{ value: FeedbackIntent; label: string }> = [
  { value: "change", label: "Request change" },
  { value: "clarify", label: "Ask a question" },
  { value: "approve-candidate", label: "Endorse option" },
  { value: "harvest-gap", label: "Report a difference" },
];

export interface FeedbackExportEnvelope {
  schemaVersion: string;
  sessionId: string;
  topicId: string;
  rev: string;
  exportedAt: string;
  comments: Array<{
    commentId: string;
    rev: string;
    artifactId: string;
    targetId: string;
    pageId: string;
    sourcePath?: string;
    sourceLine?: number;
    quote?: string;
    intent: FeedbackIntent;
    requestText: string;
    createdAt: string;
  }>;
}

export function buildFeedbackJsonPayload(
  store: WorkbenchStore,
  drafts: FeedbackDraft[]
): FeedbackExportEnvelope {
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
      createdAt: d.createdAt,
    })),
  };
}

export function formatFeedbackMarkdown(
  store: WorkbenchStore,
  drafts: FeedbackDraft[]
): string {
  const state = store.getState();
  const lines: string[] = [
    `## Workbench Feedback (${store.snapshot.sessionId} / ${store.snapshot.topicId} · ${state.activeRevId})`,
    "",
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
  return lines.join("\n");
}

async function copyTextWithFallback(
  text: string,
  fallbackTextarea: HTMLTextAreaElement
): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand / manual selection on file://
    }
  }
  try {
    fallbackTextarea.focus();
    fallbackTextarea.select();
    if (typeof document.execCommand === "function") {
      const ok = Boolean(document.execCommand("copy"));
      if (ok) return true;
    }
  } catch {
    // Fall through to manual selection
  }
  try {
    fallbackTextarea.focus();
    fallbackTextarea.select();
    if (typeof fallbackTextarea.setSelectionRange === "function") {
      fallbackTextarea.setSelectionRange(0, fallbackTextarea.value.length);
    }
  } catch {
    // Ignore selection errors in headless environments
  }
  return false;
}

function downloadJsonFile(filename: string, content: string): void {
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

export function renderFeedbackDrawer(
  container: HTMLElement,
  store: WorkbenchStore,
  onClose: () => void
): void {
  container.innerHTML = "";
  const state = store.getState();
  const revision: RevisionData = store.getActiveRevision();
  const dispositions = revision.feedbackDispositions;

  // Header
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

  // Tab bar
  const tabs = el("div", "wb-drawer-tabs");
  const draftsTab = el(
    "button",
    `wb-btn ${state.feedbackTab === "drafts" ? "wb-btn-primary" : "wb-btn-ghost"}`,
    `Drafts (${state.drafts.length})`
  );
  draftsTab.type = "button";
  draftsTab.addEventListener("click", () => store.setFeedbackTab("drafts"));

  const dispTab = el(
    "button",
    `wb-btn ${state.feedbackTab === "dispositions" ? "wb-btn-primary" : "wb-btn-ghost"}`,
    `Feedback history (${dispositions.length})`
  );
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

  // Composer section (locked to origin composerRev until explicitly re-anchored)
  const prefill = state.feedbackPrefill;
  const activePage = store.getActivePage();

  const composerRev = prefill?.composerRev ?? state.activeRevId;
  const isRevMismatch = composerRev !== state.activeRevId;
  const composerRevision = store.getRevisionById(composerRev);
  const composerTargetId = prefill?.targetId ?? state.selectedTargetId;
  const composerTarget = composerTargetId
    ? composerRevision?.targets[composerTargetId] ?? null
    : null;
  const composerPage =
    composerRevision?.pages.find((p) => p.pageId === (prefill?.pageId ?? activePage.pageId)) ??
    composerRevision?.pages[0] ??
    activePage;

  const targetId = prefill?.targetId ?? composerTarget?.targetId ?? composerPage.pageId;
  const artifactId = prefill?.artifactId ?? composerTarget?.artifactId ?? composerPage.pageId;
  const targetLabel = prefill?.targetLabel ?? composerTarget?.label ?? composerPage.title;
  const pageId = prefill?.pageId ?? composerTarget?.pageId ?? composerPage.pageId;
  const sourcePath = prefill?.sourcePath ?? composerTarget?.sourcePath;
  const sourceLine = prefill?.sourceLine ?? composerTarget?.sourceLine;

  const form = document.createElement("form");
  form.className = "wb-feedback-form";
  form.setAttribute("data-composer-rev", composerRev);
  form.appendChild(
    el(
      "p",
      "wb-feedback-reminder",
      "Comments save locally as review drafts and do not lock decisions until applied."
    )
  );

  if (isRevMismatch) {
    const revNotice = el("div", "wb-card wb-composer-rev-lock wb-status-wait");
    revNotice.setAttribute("role", "status");
    revNotice.appendChild(
      el(
        "p",
        "",
        `Composer locked to ${composerRev} while viewing ${state.activeRevId}. Saving will record this draft under ${composerRev}, or re-anchor to ${state.activeRevId} to refresh the target quote.`
      )
    );
    const reanchorBtn = el(
      "button",
      "wb-btn wb-btn-primary",
      `Re-anchor to ${state.activeRevId}`
    );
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
  if (anchor) codeMeta.appendChild(el("code", "wb-inline-code", anchor));
  targetBox.appendChild(codeMeta);
  form.appendChild(targetBox);

  // Intent selector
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
    store.updateFeedbackPrefillDraft({ intent: intentSelect.value as FeedbackIntent });
  });
  intentLabel.appendChild(intentSelect);
  form.appendChild(intentLabel);

  // Quote / region input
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

  // Request text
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
  const submitBtn = el(
    "button",
    "wb-btn wb-btn-primary",
    isRevMismatch ? `Add Draft (${composerRev})` : "Add Draft"
  );
  submitBtn.type = "submit";
  formActions.appendChild(submitBtn);
  form.appendChild(formActions);

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const text = reqTextarea.value.trim();
    if (!text) return;
    store.addDraft({
      rev: composerRev,
      targetId,
      artifactId,
      targetLabel,
      pageId,
      sourcePath,
      sourceLine,
      quote: quoteInput.value,
      intent: intentSelect.value as FeedbackIntent,
      requestText: text,
    });
  });

  body.appendChild(form);

  // Draft list
  const listSec = el("div", "wb-feedback-list-sec");
  listSec.appendChild(el("h3", "wb-subheading", `Saved Drafts (${state.drafts.length})`));

  if (state.drafts.length === 0) {
    if (state.feedbackExportNotice) {
      listSec.appendChild(el("p", "wb-export-status", state.feedbackExportNotice));
    }
    listSec.appendChild(
      el(
        "p",
        "wb-empty-note",
        "No drafts saved for this revision yet. Drafts persist safely across reloads in localStorage."
      )
    );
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

      if (d.quote) card.appendChild(el("blockquote", "wb-inspector-quote", d.quote));
      card.appendChild(el("p", "wb-draft-text", d.requestText));

      const foot = el("div", "wb-draft-foot");
      const delBtn = el("button", "wb-btn wb-btn-ghost", "Remove");
      delBtn.type = "button";
      delBtn.addEventListener("click", () => store.removeDraft(d.commentId));
      foot.appendChild(delBtn);
      card.appendChild(foot);
      listSec.appendChild(card);
    }

    // Deterministic Export Panel (Clipboard + visible selectable textarea fallback + .json download)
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
        store.markDraftsCopied(
          exportedCommentIds,
          exportedRevId,
          "Copied to clipboard — paste into manager."
        );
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
        store.markDraftsCopied(
          exportedCommentIds,
          exportedRevId,
          "JSON copied to clipboard."
        );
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
        downloadJsonFile(
          `workbench-feedback-${store.snapshot.topicId}-${exportedRevId}.json`,
          jsonText
        );
        store.markDraftsCopied(
          exportedCommentIds,
          exportedRevId,
          "Downloaded JSON feedback file."
        );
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

function renderDispositionsTab(
  container: HTMLElement,
  revision: RevisionData,
  store: WorkbenchStore
): void {
  const list = revision.feedbackDispositions;
  if (list.length === 0) {
    container.appendChild(
      el(
        "p",
        "wb-empty-note",
        `No reconciled prior-revision feedback dispositions recorded in ${revision.revId}.`
      )
    );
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
    top.appendChild(
      el(
        "span",
        "wb-chip",
        d.resolvedInRev ? `${d.rev} → ${d.resolvedInRev}` : d.rev
      )
    );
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
      foot.appendChild(
        el(
          "span",
          "wb-reanchor-note",
          `Target "${d.targetId}" is not present in ${revision.revId}; original comment & quote preserved.`
        )
      );
    }
    card.appendChild(foot);
    container.appendChild(card);
  }
}
