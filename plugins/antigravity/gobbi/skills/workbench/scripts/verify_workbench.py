#!/usr/bin/env python3
"""Verify self-contained Workbench HTML snapshots against structural and craft invariants.

Python 3.9+ standard library only.
Exit codes: 0 pass, 1 verification failure, 2 CLI usage error.
"""

from __future__ import annotations

import sys

sys.dont_write_bytecode = True  # never leave __pycache__ inside shipped skill directories

import argparse
import json
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET
from dataclasses import asdict, dataclass
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Sequence

if sys.version_info < (3, 9):
    sys.stderr.write("verify_workbench.py requires Python 3.9 or later.\n")
    raise SystemExit(2)

VALID_PAGE_KINDS = frozenset({"overview", "design", "discussion", "plan", "results"})
VALID_SHEET_READINESS = frozenset({"ready", "draft", "planned"})
VALID_FIGURE_CHART_KINDS = frozenset({"pipeline", "stacked-bars", "rate-scope", "decision-map"})
STRICT_CHECK_STATUSES = frozenset({"passed", "failed", "not run", "inconclusive", "stale-needs-rerun"})
VALID_DECISION_DISPOSITIONS = frozenset({"open", "locked", "accepted", "overturned"})
VALID_FEEDBACK_INTENTS = frozenset({"change", "clarify", "approve-candidate", "harvest-gap"})
VALID_FEEDBACK_DISPOSITIONS = frozenset({"copied", "received", "resolved", "deferred"})
COUNT_KEYS = ("executed", "passed", "failed", "notRun", "inconclusive")

EXTERNAL_URL_RE = re.compile(r"^(?:https?:)?//", re.IGNORECASE)
IGNORED_SCHEME_RE = re.compile(r"^(?:data:|blob:|mailto:|tel:|javascript:|#)", re.IGNORECASE)
CSS_IMPORT_RE = re.compile(
    r"""@import\s+(?:url\(\s*(['"]?)(.*?)\1\s*\)|(['"])(.*?)\3)""",
    re.IGNORECASE,
)
CSS_URL_RE = re.compile(r"""url\(\s*(['"]?)(.*?)\1\s*\)""", re.IGNORECASE)
CSS_WB_DECL_RE = re.compile(r"(--wb-[a-zA-Z0-9_-]+)\s*:")
CSS_WB_VAR_REF_RE = re.compile(r"var\(\s*(--wb-[a-zA-Z0-9_-]+)\b")
XLINK_HREF_RE = re.compile(r"""\bxlink:href\s*=""", re.IGNORECASE)
XMLNS_XLINK_RE = re.compile(r"""\bxmlns:xlink\s*=""", re.IGNORECASE)
USE_HREF_RE = re.compile(
    r"""<use\b[^>]*?\b(?:xlink:)?href\s*=\s*(?:"([^"]*)"|'([^']*)')""",
    re.IGNORECASE | re.DOTALL,
)
VIEWBOX_NUM_RE = re.compile(r"^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$")
EVIDENCE_NOT_RUN_CAPS_RE = re.compile(r"(?<!\b0\s)\bNOT\s+RUN\b")
EVIDENCE_NOT_RUN_PHRASE_RE = re.compile(
    r"(?:^|[;:,(\[]\s*)(?:not\s+run|unrun|not\s+executed)\b(?!\s*[:=]\s*0\b)",
    re.IGNORECASE,
)
EVIDENCE_NOT_RUN_NONZERO_RE = re.compile(
    r"\b(?:[1-9]\d*\s+not\s+run|not\s+run\s*[:=]\s*[1-9]\d*|0\s+executed)\b",
    re.IGNORECASE,
)
JS_BLOCK_COMMENT_RE = re.compile(r"/\*[\s\S]*?\*/")
JS_LINE_COMMENT_RE = re.compile(r"(^|[^:\\])//[^\n]*", re.MULTILINE)
ESM_SYNTAX_RE = re.compile(
    r"""^\s*(?:import\s+(?:[\w*{][^;\n]*?\s+from\s+)?['"][^'"]+['"]|export\s+(?:default\b|const\b|let\b|var\b|function\b|async\s+function\b|class\b|\*|\{))""",
    re.MULTILINE,
)
ENGINE_ASSIGN_RE = re.compile(r"\bWorkbenchEngine\s*=")
ENGINE_SNAPSHOT_LOOKUP_RE = re.compile(
    r"""\bgetElementById\s*\(\s*(["'])wb-snapshot-data\1\s*\)"""
)

NODE_ENGINE_BOOT_PROBE = r"""
const fs = require("node:fs");
const vm = require("node:vm");

const code = fs.readFileSync(0, "utf8");
let lookedUpSnapshot = false;
const domReadyListeners = [];

const docObj = {
  readyState: "loading",
  documentElement: { setAttribute() {}, removeAttribute() {}, dataset: {} },
  body: { prepend() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [] },
  getElementById: (id) => {
    if (id === "wb-snapshot-data") lookedUpSnapshot = true;
    return null;
  },
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: (type, fn) => {
    if (type === "DOMContentLoaded" && typeof fn === "function") domReadyListeners.push(fn);
  },
  removeEventListener: () => {},
  createElement: () => ({ style: {}, className: "", setAttribute() {}, appendChild() {}, append() {} }),
  createElementNS: () => ({ style: {}, setAttribute() {}, appendChild() {}, append() {} }),
  createTextNode: () => ({}),
};

const storageObj = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
};

const windowObj = {
  document: docObj,
  localStorage: storageObj,
  navigator: {},
  location: { hash: "" },
  history: { replaceState: () => {} },
  innerWidth: 1280,
  addEventListener: () => {},
  removeEventListener: () => {},
  setTimeout: () => 0,
  clearTimeout: () => {},
  setInterval: () => 0,
  clearInterval: () => {},
  matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
};
windowObj.window = windowObj;
windowObj.self = windowObj;
windowObj.globalThis = windowObj;

const context = vm.createContext({
  window: windowObj,
  self: windowObj,
  document: docObj,
  localStorage: storageObj,
  navigator: windowObj.navigator,
  location: windowObj.location,
  history: windowObj.history,
  CSS: { escape: (s) => s },
  URLSearchParams,
  Blob,
  URL,
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  performance: { now: () => 0 },
  console: { log() {}, warn() {}, error() {}, info() {} },
});

try {
  vm.runInContext(code, context, { timeout: 3000 });
  const eng = windowObj.WorkbenchEngine;
  if (!eng || typeof eng !== "object" || typeof eng.mount !== "function") {
    process.exit(1);
  }
  if (typeof eng.bootFromDocument === "function") {
    eng.bootFromDocument();
  } else if (domReadyListeners.length > 0) {
    for (const fn of domReadyListeners) fn();
  }
  if (!lookedUpSnapshot) {
    process.exit(1);
  }
  process.stdout.write("BOOTABLE_ENGINE_OK\n");
} catch (_err) {
  process.exit(1);
}
"""


@dataclass(frozen=True)
class Finding:
    check: str
    path: str
    message: str
    severity: str = "error"
    line: int | None = None


class _DuplicateKeyTrackingDecoder:
    """Tracks duplicate JSON object keys during json.loads() via object_pairs_hook."""

    def __init__(self) -> None:
        self.duplicates: list[str] = []

    def hook(self, pairs: list[tuple[str, Any]]) -> dict[str, Any]:
        result: dict[str, Any] = {}
        for key, value in pairs:
            if key in result:
                self.duplicates.append(key)
            result[key] = value
        return result


class _WorkbenchHTMLParser(HTMLParser):
    """Collects scripts, styles, asset tags, and snapshot JSON from an HTML file."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.module_scripts: list[tuple[int, str]] = []
        self.classic_external_scripts: list[tuple[int, str]] = []
        self.snapshot_scripts: list[tuple[int, str]] = []
        self.asset_refs: list[tuple[int, str, str, str]] = []  # (line, tag, attr, value)
        self.inline_styles: list[tuple[int, str]] = []
        self.inline_script_ranges: list[tuple[int, int]] = []
        self._in_snapshot_script = False
        self._snapshot_start_line = 0
        self._snapshot_chunks: list[str] = []
        self._in_style = False
        self._style_start_line = 0
        self._style_chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_l = tag.lower()
        line = self.getpos()[0]
        attr_map = {k.lower(): (v or "") for k, v in attrs}

        if tag_l == "script":
            script_type = attr_map.get("type", "").strip().lower()
            src = attr_map.get("src", "").strip()
            if script_type == "module":
                self.module_scripts.append((line, src or "<inline>"))
            if src:
                self.asset_refs.append((line, "script", "src", src))
                if script_type in ("", "text/javascript", "application/javascript"):
                    self.classic_external_scripts.append((line, src))
            if attr_map.get("id", "").strip() == "wb-snapshot-data":
                self._in_snapshot_script = True
                self._snapshot_start_line = line
                self._snapshot_chunks = []
        elif tag_l == "link":
            href = attr_map.get("href", "").strip()
            if href:
                self.asset_refs.append((line, "link", "href", href))
        elif tag_l in ("img", "source", "audio", "video", "embed"):
            src = attr_map.get("src", "").strip()
            if src:
                self.asset_refs.append((line, tag_l, "src", src))
        elif tag_l == "object":
            data = attr_map.get("data", "").strip()
            if data:
                self.asset_refs.append((line, "object", "data", data))
        elif tag_l == "style":
            self._in_style = True
            self._style_start_line = line
            self._style_chunks = []

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        tag_l = tag.lower()
        if tag_l == "script" and self._in_snapshot_script:
            self._in_snapshot_script = False
        if tag_l == "style" and self._in_style:
            self._in_style = False

    def handle_data(self, data: str) -> None:
        if self._in_snapshot_script:
            self._snapshot_chunks.append(data)
        if self._in_style:
            self._style_chunks.append(data)

    def handle_endtag(self, tag: str) -> None:
        tag_l = tag.lower()
        if tag_l == "script" and self._in_snapshot_script:
            self.snapshot_scripts.append(
                (self._snapshot_start_line, "".join(self._snapshot_chunks))
            )
            self._in_snapshot_script = False
            self._snapshot_chunks = []
        elif tag_l == "style" and self._in_style:
            self.inline_styles.append((self._style_start_line, "".join(self._style_chunks)))
            self._in_style = False
            self._style_chunks = []


def _strip_scripts_and_styles(html: str) -> str:
    """Replace <script> and <style> bodies with newlines preserving line numbers."""

    def _blank(match: re.Match[str]) -> str:
        text = match.group(0)
        return "\n" * text.count("\n")

    cleaned = re.sub(r"<script\b[^>]*>[\s\S]*?</script>", _blank, html, flags=re.IGNORECASE)
    cleaned = re.sub(r"<style\b[^>]*>[\s\S]*?</style>", _blank, cleaned, flags=re.IGNORECASE)
    return cleaned


def _extract_top_level_svgs(html_without_scripts: str) -> list[tuple[int, str]]:
    """Extract top-level inline <svg>...</svg> blocks with 1-based start line numbers."""
    blocks: list[tuple[int, str]] = []
    token_re = re.compile(r"<svg\b[^>]*>|</svg\s*>", re.IGNORECASE)
    depth = 0
    start_idx = -1

    for match in token_re.finditer(html_without_scripts):
        tok = match.group(0)
        is_close = tok.lower().startswith("</svg")
        is_self_closing = not is_close and tok.rstrip().endswith("/>")
        if is_self_closing:
            if depth == 0:
                line = html_without_scripts.count("\n", 0, match.start()) + 1
                blocks.append((line, tok))
            continue
        if not is_close:
            if depth == 0:
                start_idx = match.start()
            depth += 1
        else:
            if depth > 0:
                depth -= 1
                if depth == 0 and start_idx >= 0:
                    line = html_without_scripts.count("\n", 0, start_idx) + 1
                    blocks.append((line, html_without_scripts[start_idx : match.end()]))
                    start_idx = -1

    if depth > 0 and start_idx >= 0:
        line = html_without_scripts.count("\n", 0, start_idx) + 1
        blocks.append((line, html_without_scripts[start_idx:]))

    return blocks


def _strip_query_and_hash(ref: str) -> str:
    no_hash = ref.split("#", 1)[0]
    return no_hash.split("?", 1)[0]


def _local_tag(tag: str) -> str:
    if "}" in tag:
        return tag.split("}", 1)[1].lower()
    return tag.lower()


def _validate_viewbox(viewbox: str) -> bool:
    parts = viewbox.replace(",", " ").split()
    if len(parts) != 4:
        return False
    if not all(VIEWBOX_NUM_RE.match(p) for p in parts):
        return False
    vals = [float(p) for p in parts]
    return vals[2] > 0 and vals[3] > 0


def _detect_dag_cycle(
    task_ids: list[str], deps_map: dict[str, list[str]]
) -> list[str] | None:
    """Return the exact ordered cycle path [a, b, ..., a] if a cycle exists, else None."""
    state: dict[str, int] = {}  # 0=unvisited, 1=visiting, 2=done
    stack: list[str] = []

    def dfs(node: str) -> list[str] | None:
        state[node] = 1
        stack.append(node)
        for dep in deps_map.get(node, []):
            if dep not in deps_map:
                continue
            st = state.get(dep, 0)
            if st == 1:
                idx = stack.index(dep)
                return stack[idx:] + [dep]
            if st == 0:
                found = dfs(dep)
                if found is not None:
                    return found
        stack.pop()
        state[node] = 2
        return None

    for tid in task_ids:
        if state.get(tid, 0) == 0:
            cycle = dfs(tid)
            if cycle is not None:
                return cycle
    return None


def _check_css_assets(
    css_text: str,
    base_dir: Path,
    display_path: str,
    base_line: int,
    findings: list[Finding],
    checked_css_files: set[Path],
    defined_wb_css_vars: set[str] | None = None,
) -> None:
    """Validate @import and url(...) references inside inline <style> or local CSS files."""
    if defined_wb_css_vars is not None:
        css_no_comments = JS_BLOCK_COMMENT_RE.sub("", css_text)
        defined_wb_css_vars.update(CSS_WB_DECL_RE.findall(css_no_comments))

    # Check @import rules
    for match in CSS_IMPORT_RE.finditer(css_text):
        raw_ref = (match.group(2) or match.group(4) or "").strip()
        line = base_line + css_text.count("\n", 0, match.start())
        if not raw_ref:
            continue
        if EXTERNAL_URL_RE.match(raw_ref):
            findings.append(
                Finding(
                    "no-external-assets",
                    display_path,
                    f"External CSS @import forbidden: {raw_ref}",
                    line=line,
                )
            )
            continue
        if IGNORED_SCHEME_RE.match(raw_ref):
            continue
        clean = _strip_query_and_hash(raw_ref)
        target = (base_dir / clean).resolve()
        if not target.is_file():
            findings.append(
                Finding(
                    "local-assets",
                    display_path,
                    f"Missing local CSS @import target: {raw_ref}",
                    line=line,
                )
            )
        elif target not in checked_css_files:
            checked_css_files.add(target)
            _check_css_assets(
                target.read_text(encoding="utf-8", errors="replace"),
                target.parent,
                str(target),
                1,
                findings,
                checked_css_files,
                defined_wb_css_vars,
            )

    # Check url(...) references (including @font-face font files)
    for match in CSS_URL_RE.finditer(css_text):
        raw_ref = (match.group(2) or "").strip()
        line = base_line + css_text.count("\n", 0, match.start())
        if not raw_ref or IGNORED_SCHEME_RE.match(raw_ref):
            continue
        if EXTERNAL_URL_RE.match(raw_ref):
            findings.append(
                Finding(
                    "no-external-assets",
                    display_path,
                    f"External CSS url() asset forbidden: {raw_ref}",
                    line=line,
                )
            )
            continue
        clean = _strip_query_and_hash(raw_ref)
        if not clean:
            continue
        target = (base_dir / clean).resolve()
        if not target.is_file():
            findings.append(
                Finding(
                    "local-assets",
                    display_path,
                    f"Missing local CSS url() asset on disk: {raw_ref}",
                    line=line,
                )
            )


def _check_inline_svgs(
    html_without_scripts: str,
    display_path: str,
    findings: list[Finding],
) -> tuple[set[str], set[str]]:
    """Verify inline SVG XML, viewBoxes, zero nested <symbol>, xmlns:xlink, and <use> refs.

    Returns (declared_symbol_ids, declared_all_svg_ids).
    """
    symbol_ids: set[str] = set()
    all_svg_ids: set[str] = set()
    svg_blocks = _extract_top_level_svgs(html_without_scripts)

    for start_line, block in svg_blocks:
        if XLINK_HREF_RE.search(block) and not XMLNS_XLINK_RE.search(block):
            findings.append(
                Finding(
                    "svg-sprite",
                    display_path,
                    "SVG uses xlink:href without declaring xmlns:xlink on <svg>.",
                    line=start_line,
                )
            )

        try:
            root = ET.fromstring(block)
        except ET.ParseError as exc:
            findings.append(
                Finding(
                    "svg-sprite",
                    display_path,
                    f"Invalid inline SVG XML: {exc}",
                    line=start_line,
                )
            )
            continue

        def walk(elem: ET.Element, in_symbol: bool) -> None:
            tag = _local_tag(elem.tag)
            elem_id = (elem.attrib.get("id") or "").strip()
            if elem_id:
                all_svg_ids.add(elem_id)

            next_in_symbol = in_symbol
            if tag == "symbol":
                if in_symbol:
                    findings.append(
                        Finding(
                            "svg-sprite",
                            display_path,
                            f"Nested <symbol id='{elem_id or '<missing>'}'> inside another <symbol> is forbidden.",
                            line=start_line,
                        )
                    )
                if not elem_id:
                    findings.append(
                        Finding(
                            "svg-sprite",
                            display_path,
                            "Inline <symbol> is missing a required id attribute.",
                            line=start_line,
                        )
                    )
                else:
                    if not (elem_id.startswith("wb-ico-") or elem_id.startswith("brand-")):
                        findings.append(
                            Finding(
                                "svg-sprite",
                                display_path,
                                f"Inline <symbol id='{elem_id}'> must use 'wb-ico-' or 'brand-' ID prefix.",
                                line=start_line,
                            )
                        )
                    if elem_id in symbol_ids:
                        findings.append(
                            Finding(
                                "svg-sprite",
                                display_path,
                                f"Duplicate inline SVG <symbol id='{elem_id}'>.",
                                line=start_line,
                            )
                        )
                    symbol_ids.add(elem_id)

                vb = (elem.attrib.get("viewBox") or "").strip()
                if vb != "0 0 24 24":
                    findings.append(
                        Finding(
                            "svg-sprite",
                            display_path,
                            f"Inline <symbol id='{elem_id or '<missing>'}'> must declare exact viewBox='0 0 24 24' (got '{vb}').",
                            line=start_line,
                        )
                    )
                next_in_symbol = True

            for child in elem:
                walk(child, next_in_symbol)

        walk(root, False)

    # Check all <use href="#..."> / <use xlink:href="#..."> references across HTML
    for match in USE_HREF_RE.finditer(html_without_scripts):
        ref = (match.group(1) or match.group(2) or "").strip()
        line = html_without_scripts.count("\n", 0, match.start()) + 1
        if not ref.startswith("#"):
            continue
        target_id = ref[1:]
        if target_id not in symbol_ids and target_id not in all_svg_ids:
            findings.append(
                Finding(
                    "svg-sprite",
                    display_path,
                    f"Unresolved SVG <use href='{ref}'>: no declared <symbol id='{target_id}'> found.",
                    line=line,
                )
            )

    return symbol_ids, all_svg_ids


def _validate_snapshot_data(
    raw_json: str,
    script_line: int,
    html_dir: Path,
    display_path: str,
    declared_symbol_ids: set[str],
    findings: list[Finding],
    defined_wb_css_vars: set[str] | None = None,
) -> None:
    """Validate snapshot schema, unique targets, acyclic Plan DAG, strict enums, and disposition continuity."""
    tracker = _DuplicateKeyTrackingDecoder()
    try:
        data = json.loads(raw_json, object_pairs_hook=tracker.hook)
    except json.JSONDecodeError as exc:
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"Embedded #wb-snapshot-data JSON parse error: {exc}",
                line=script_line,
            )
        )
        return

    if tracker.duplicates:
        dups = ", ".join(sorted(set(tracker.duplicates)))
        findings.append(
            Finding(
                "targets-and-dag",
                display_path,
                f"Duplicate JSON object keys detected in #wb-snapshot-data: {dups}",
                line=script_line,
            )
        )

    if not isinstance(data, dict):
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                "Snapshot root must be a JSON object.",
                line=script_line,
            )
        )
        return

    for field in ("schemaVersion", "sessionId", "topicId", "projectTitle", "activeRev"):
        val = data.get(field)
        if not isinstance(val, str) or not val.strip():
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Missing or empty required top-level string field '{field}'.",
                    line=script_line,
                )
            )

    revisions = data.get("revisions")
    if not isinstance(revisions, list) or len(revisions) == 0:
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                "Snapshot 'revisions' must be a non-empty array.",
                line=script_line,
            )
        )
        return

    rev_ids: list[str] = []
    seen_revs: set[str] = set()
    for idx, rev in enumerate(revisions):
        if not isinstance(rev, dict):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"revisions[{idx}] must be an object.",
                    line=script_line,
                )
            )
            continue
        rid = rev.get("revId")
        if not isinstance(rid, str) or not rid.strip():
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"revisions[{idx}] missing non-empty string 'revId'.",
                    line=script_line,
                )
            )
            continue
        if rid in seen_revs:
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Duplicate revision id '{rid}'.",
                    line=script_line,
                )
            )
        seen_revs.add(rid)
        rev_ids.append(rid)

    active_rev = data.get("activeRev")
    if isinstance(active_rev, str) and active_rev.strip() and active_rev not in seen_revs:
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"activeRev '{active_rev}' does not match any revId in revisions ({rev_ids}).",
                line=script_line,
            )
        )

    prior_comments: dict[str, dict[str, Any]] = {}
    prior_rev_id: str | None = None

    for rev in revisions:
        if not isinstance(rev, dict):
            continue
        rev_id = str(rev.get("revId", "<unknown>"))
        rev_commit = str(rev.get("commit") or "").strip()

        for req_str in ("label", "commit", "generatedAt"):
            if not isinstance(rev.get(req_str), str) or not str(rev.get(req_str)).strip():
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' missing non-empty string '{req_str}'.",
                        line=script_line,
                    )
                )

        summary_obj = rev.get("summary")
        if not isinstance(summary_obj, dict):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' missing object 'summary'.",
                    line=script_line,
                )
            )
            summary_obj = {}

        quantified_ver_counts: list[dict[str, int]] = []
        sheet_index_sections: list[tuple[str, dict[str, Any]]] = []
        page_numbered_sheets: dict[str, list[str]] = {}
        page_kinds: dict[str, str] = {}
        pages_using_brand_icons: set[str] = set()
        discussion_gate_targets: set[str] = set()

        pages = rev.get("pages")
        page_ids: set[str] = set()
        if not isinstance(pages, list) or len(pages) == 0:
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' must declare a non-empty 'pages' array.",
                    line=script_line,
                )
            )
            pages = []

        for p_idx, page in enumerate(pages):
            if not isinstance(page, dict):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' pages[{p_idx}] must be an object.",
                        line=script_line,
                    )
                )
                continue
            pid = page.get("pageId")
            if not isinstance(pid, str) or not pid.strip():
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' pages[{p_idx}] missing non-empty 'pageId'.",
                        line=script_line,
                    )
                )
            elif pid in page_ids:
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' has duplicate pageId '{pid}'.",
                        line=script_line,
                    )
                )
            else:
                page_ids.add(pid)

            pkind = page.get("kind")
            if isinstance(pid, str) and pid.strip() and isinstance(pkind, str):
                page_kinds[pid] = pkind
            if pkind not in VALID_PAGE_KINDS:
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' page '{pid}' has invalid kind '{pkind}' (expected one of {sorted(VALID_PAGE_KINDS)}).",
                        line=script_line,
                    )
                )

            if not isinstance(page.get("title"), str) or not str(page.get("title")).strip():
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' page '{pid}' missing non-empty 'title'.",
                        line=script_line,
                    )
                )

            for opt_page_str in ("pageCode", "status"):
                if opt_page_str in page and page[opt_page_str] is not None:
                    if not isinstance(page[opt_page_str], str) or not page[opt_page_str].strip():
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"Revision '{rev_id}' page '{pid}' field '{opt_page_str}' must be a non-empty string when provided.",
                                line=script_line,
                            )
                        )

            if "summaryStrip" in page and page["summaryStrip"] is not None:
                _validate_summary_strip(
                    page["summaryStrip"],
                    f"Revision '{rev_id}' page '{pid}' summaryStrip",
                    display_path,
                    script_line,
                    findings,
                )

            sections = page.get("sections")
            if not isinstance(sections, list):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' page '{pid}' missing 'sections' array.",
                        line=script_line,
                    )
                )
                continue

            for sec in sections:
                if not isinstance(sec, dict):
                    continue
                sec_id = str(sec.get("id", "<unnamed>"))
                sec_kind = sec.get("kind")

                if "sheetNo" in sec and sec["sheetNo"] is not None:
                    if not isinstance(sec["sheetNo"], str) or not sec["sheetNo"].strip():
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"Revision '{rev_id}' section '{sec_id}' field 'sheetNo' must be a non-empty string when provided.",
                                line=script_line,
                            )
                        )
                    elif isinstance(pid, str) and pid.strip():
                        page_numbered_sheets.setdefault(pid, []).append(sec["sheetNo"].strip())
                if "caption" in sec and sec["caption"] is not None and not isinstance(sec["caption"], str):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' section '{sec_id}' field 'caption' must be a string when provided.",
                            line=script_line,
                        )
                    )
                if "summaryStrip" in sec and sec["summaryStrip"] is not None:
                    _validate_summary_strip(
                        sec["summaryStrip"],
                        f"Revision '{rev_id}' section '{sec_id}' summaryStrip",
                        display_path,
                        script_line,
                        findings,
                    )

                if sec_kind == "decision-gate" and pkind != "discussion":
                    findings.append(
                        Finding(
                            "design-purity" if pkind == "design" else "decision-ownership",
                            display_path,
                            f"Revision '{rev_id}' {pkind} page '{pid}' section '{sec_id}' must not embed 'decision-gate'; place decisions exclusively on a 'discussion' page and link via 'decisionRefs'.",
                            line=script_line,
                        )
                    )
                elif sec_kind == "decision-gate" and pkind == "discussion":
                    sec_tid = sec.get("targetId")
                    if isinstance(sec_tid, str) and sec_tid.strip():
                        discussion_gate_targets.add(sec_tid.strip())
                    gate_obj = sec.get("gate")
                    if isinstance(gate_obj, dict):
                        gate_tid = gate_obj.get("targetId")
                        if isinstance(gate_tid, str) and gate_tid.strip():
                            discussion_gate_targets.add(gate_tid.strip())

                if sec_kind == "sheet-index":
                    sheet_index_sections.append((str(pid), sec))
                elif sec_kind == "task-graph":
                    graph_obj = sec.get("graph")
                    _validate_task_graph(
                        graph_obj,
                        rev_id,
                        str(pid),
                        declared_symbol_ids,
                        pages_using_brand_icons,
                        display_path,
                        script_line,
                        findings,
                    )
                    if isinstance(graph_obj, dict) and isinstance(graph_obj.get("diagram"), dict):
                        _validate_figure_icons(
                            graph_obj.get("diagram"),
                            rev_id,
                            str(pid),
                            declared_symbol_ids,
                            pages_using_brand_icons,
                            display_path,
                            script_line,
                            findings,
                        )
                elif sec_kind == "ledger":
                    row_counts = _validate_ledger(
                        sec.get("ledger"),
                        rev_id,
                        rev_commit,
                        str(pid),
                        declared_symbol_ids,
                        pages_using_brand_icons,
                        display_path,
                        script_line,
                        findings,
                    )
                    quantified_ver_counts.extend(row_counts)
                elif sec_kind == "ontology-table":
                    o_rows = sec.get("rows")
                    if isinstance(o_rows, list):
                        for r_idx, orow in enumerate(o_rows):
                            if isinstance(orow, dict) and "brandIcon" in orow and orow["brandIcon"] is not None:
                                _check_brand_icon_ref(
                                    orow["brandIcon"],
                                    f"Revision '{rev_id}' ontology-table '{sec_id}' rows[{r_idx}]",
                                    str(pid),
                                    declared_symbol_ids,
                                    pages_using_brand_icons,
                                    display_path,
                                    script_line,
                                    findings,
                                )
                elif sec_kind == "review-verdicts":
                    _validate_review_verdicts(
                        sec,
                        rev_id,
                        rev_commit,
                        str(pid),
                        declared_symbol_ids,
                        pages_using_brand_icons,
                        display_path,
                        script_line,
                        findings,
                    )
                elif sec_kind == "decision-gate":
                    _validate_decision_gate(
                        sec.get("gate"),
                        rev_id,
                        str(pid),
                        declared_symbol_ids,
                        pages_using_brand_icons,
                        display_path,
                        script_line,
                        findings,
                    )
                elif sec_kind == "figure":
                    _validate_figure_icons(
                        sec.get("diagram"),
                        rev_id,
                        str(pid),
                        declared_symbol_ids,
                        pages_using_brand_icons,
                        display_path,
                        script_line,
                        findings,
                    )
                elif sec_kind == "specimen-grid":
                    _validate_specimen_assets(
                        sec.get("grid"),
                        rev_id,
                        str(pid),
                        html_dir,
                        declared_symbol_ids,
                        pages_using_brand_icons,
                        display_path,
                        script_line,
                        findings,
                    )

        # Validate summary.verificationTotals exact roll-up when present
        raw_totals = summary_obj.get("verificationTotals")
        if raw_totals is not None:
            parsed_totals = _parse_verification_counts(
                raw_totals,
                f"Revision '{rev_id}' summary.verificationTotals",
                display_path,
                script_line,
                findings,
            )
            if parsed_totals is not None:
                if not quantified_ver_counts:
                    findings.append(
                        Finding(
                            "verification-consistency",
                            display_path,
                            f"Revision '{rev_id}' declares summary.verificationTotals but zero verification ledger tier rows supply structured 'counts'.",
                            line=script_line,
                        )
                    )
                else:
                    summed = {
                        k: sum(rc[k] for rc in quantified_ver_counts)
                        for k in COUNT_KEYS
                    }
                    mismatches = [
                        f"{k}: summary={parsed_totals[k]} != tiers={summed[k]}"
                        for k in COUNT_KEYS
                        if parsed_totals[k] != summed[k]
                    ]
                    if mismatches:
                        findings.append(
                            Finding(
                                "verification-consistency",
                                display_path,
                                f"Revision '{rev_id}' summary.verificationTotals disagrees with verification tier row sums ({'; '.join(mismatches)}).",
                                line=script_line,
                            )
                        )

        # Validate targets registry
        targets = rev.get("targets")
        if not isinstance(targets, dict):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' missing 'targets' object.",
                    line=script_line,
                )
            )
            targets = {}

        for pid in sorted(page_ids):
            if pid not in targets:
                findings.append(
                    Finding(
                        "targets-and-dag",
                        display_path,
                        f"Revision '{rev_id}' page '{pid}' is missing a registered target entry in revision.targets.",
                        line=script_line,
                    )
                )

        seen_target_ids: set[str] = set()
        for tkey, tval in targets.items():
            if not isinstance(tval, dict):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' target '{tkey}' must be an object.",
                        line=script_line,
                    )
                )
                continue
            tid = tval.get("targetId")
            if not isinstance(tid, str) or not tid.strip():
                findings.append(
                    Finding(
                        "targets-and-dag",
                        display_path,
                        f"Revision '{rev_id}' target '{tkey}' missing non-empty 'targetId'.",
                        line=script_line,
                    )
                )
                continue
            if tid != tkey:
                findings.append(
                    Finding(
                        "targets-and-dag",
                        display_path,
                        f"Revision '{rev_id}' target key '{tkey}' does not match targetId '{tid}'.",
                        line=script_line,
                    )
                )
            if tid in seen_target_ids:
                findings.append(
                    Finding(
                        "targets-and-dag",
                        display_path,
                        f"Revision '{rev_id}' has duplicate targetId '{tid}'.",
                        line=script_line,
                    )
                )
            seen_target_ids.add(tid)

            tpage = tval.get("pageId")
            if not isinstance(tpage, str) or tpage not in page_ids:
                findings.append(
                    Finding(
                        "targets-and-dag",
                        display_path,
                        f"Revision '{rev_id}' target '{tid}' references unknown pageId '{tpage}'.",
                        line=script_line,
                    )
                )

            for req_tfield in ("artifactId", "kind", "label"):
                if not isinstance(tval.get(req_tfield), str) or not str(tval.get(req_tfield)).strip():
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' target '{tid}' missing non-empty '{req_tfield}'.",
                            line=script_line,
                        )
                    )

        # Validate Sheet Index referential integrity + numbered sheet & page completeness against targets & pages
        for si_page_id, si_sec in sheet_index_sections:
            _validate_sheet_index(
                si_sec,
                rev_id,
                si_page_id,
                page_ids,
                page_kinds,
                page_numbered_sheets,
                targets,
                declared_symbol_ids,
                pages_using_brand_icons,
                display_path,
                script_line,
                findings,
            )

        # Enforce cross-page official brand icon coverage when brand-* sprite symbols are declared
        declared_brand_symbols = {s for s in declared_symbol_ids if s.startswith("brand-")}
        if declared_brand_symbols and len(page_ids) >= 2:
            sample_syms = ", ".join(sorted(declared_brand_symbols)[:5])
            used_pages = ", ".join(sorted(pages_using_brand_icons)) or "none"
            if len(page_ids) >= 4:
                has_non_overview_design = any(
                    page_kinds.get(p) not in ("overview", "design")
                    for p in pages_using_brand_icons
                )
                if len(pages_using_brand_icons) < 3 or not has_non_overview_design:
                    findings.append(
                        Finding(
                            "brand-icon-coverage",
                            display_path,
                            f"Revision '{rev_id}' declares brand-* SVG symbol(s) ({sample_syms}) across {len(page_ids)} pages, but uses official brand icons on only {len(pages_using_brand_icons)} page(s) ({used_pages}); v3 snapshots with >=4 pages require brand icon usage on at least 3 distinct pages including at least one non-overview/non-design page.",
                            line=script_line,
                        )
                    )
            elif len(pages_using_brand_icons) < 2:
                findings.append(
                    Finding(
                        "brand-icon-coverage",
                        display_path,
                        f"Revision '{rev_id}' declares brand-* SVG symbol(s) ({sample_syms}) across {len(page_ids)} pages, but uses official brand icons on only {len(pages_using_brand_icons)} page(s) ({used_pages}); v3 requires brand icon usage across at least 2 pages.",
                        line=script_line,
                    )
                )

        # Validate targetId referential integrity across sections, decisions, deltas, summary strips, rows & tasks
        _validate_revision_target_refs(
            rev,
            rev_id,
            targets,
            page_kinds,
            discussion_gate_targets,
            display_path,
            script_line,
            findings,
        )

        # Validate inline SVG CSS custom properties (--wb-*) against linked CSS
        if defined_wb_css_vars is not None:
            _validate_inline_svg_css_vars(
                rev, rev_id, defined_wb_css_vars, display_path, script_line, findings
            )

        # Validate feedbackDispositions + cross-revision continuity
        dispositions = rev.get("feedbackDispositions")
        if not isinstance(dispositions, list):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' missing 'feedbackDispositions' array.",
                    line=script_line,
                )
            )
            dispositions = []

        current_comments: dict[str, dict[str, Any]] = {}
        for d_idx, disp in enumerate(dispositions):
            if not isinstance(disp, dict):
                findings.append(
                    Finding(
                        "feedback-continuity",
                        display_path,
                        f"Revision '{rev_id}' feedbackDispositions[{d_idx}] must be an object.",
                        line=script_line,
                    )
                )
                continue

            cid = disp.get("commentId")
            if not isinstance(cid, str) or not cid.strip():
                findings.append(
                    Finding(
                        "feedback-continuity",
                        display_path,
                        f"Revision '{rev_id}' feedbackDispositions[{d_idx}] missing 'commentId'.",
                        line=script_line,
                    )
                )
            elif cid in current_comments:
                findings.append(
                    Finding(
                        "feedback-continuity",
                        display_path,
                        f"Revision '{rev_id}' has duplicate commentId '{cid}'.",
                        line=script_line,
                    )
                )
            else:
                current_comments[cid] = disp

            d_rev = disp.get("rev")
            if not isinstance(d_rev, str) or d_rev not in seen_revs:
                findings.append(
                    Finding(
                        "feedback-continuity",
                        display_path,
                        f"Revision '{rev_id}' comment '{cid}' references unknown origin rev '{d_rev}'.",
                        line=script_line,
                    )
                )

            resolved_in = disp.get("resolvedInRev")
            if resolved_in is not None and (
                not isinstance(resolved_in, str) or resolved_in not in seen_revs
            ):
                findings.append(
                    Finding(
                        "feedback-continuity",
                        display_path,
                        f"Revision '{rev_id}' comment '{cid}' has invalid resolvedInRev '{resolved_in}'.",
                        line=script_line,
                    )
                )

            intent = disp.get("intent")
            if intent not in VALID_FEEDBACK_INTENTS:
                findings.append(
                    Finding(
                        "status-enum",
                        display_path,
                        f"Revision '{rev_id}' comment '{cid}' has invalid intent '{intent}' (expected {sorted(VALID_FEEDBACK_INTENTS)}).",
                        line=script_line,
                    )
                )

            d_state = disp.get("disposition")
            if d_state not in VALID_FEEDBACK_DISPOSITIONS:
                findings.append(
                    Finding(
                        "status-enum",
                        display_path,
                        f"Revision '{rev_id}' comment '{cid}' has invalid disposition '{d_state}' (expected {sorted(VALID_FEEDBACK_DISPOSITIONS)}).",
                        line=script_line,
                    )
                )

            target_id = disp.get("targetId")
            if not isinstance(target_id, str) or not target_id.strip():
                findings.append(
                    Finding(
                        "feedback-continuity",
                        display_path,
                        f"Revision '{rev_id}' comment '{cid}' missing 'targetId'.",
                        line=script_line,
                    )
                )
            elif target_id not in targets:
                re_anchor = disp.get("reAnchorNeeded") is True or disp.get("status") == "re-anchor-needed"
                has_preserved_context = bool(
                    (isinstance(disp.get("quote"), str) and disp["quote"].strip())
                    or (isinstance(disp.get("requestText"), str) and disp["requestText"].strip())
                )
                if not re_anchor or not has_preserved_context:
                    findings.append(
                        Finding(
                            "feedback-continuity",
                            display_path,
                            f"Revision '{rev_id}' comment '{cid}' targets missing targetId '{target_id}' without explicit reAnchorNeeded=true and preserved quote/requestText.",
                            line=script_line,
                        )
                    )

            # Enforce immutable origin identity across revisions (r1 -> r2)
            if isinstance(cid, str) and cid in prior_comments:
                prev = prior_comments[cid]
                prev_rev_label = prev.get("_seenInRev", prior_rev_id or "<prior>")
                if disp.get("rev") != prev.get("rev"):
                    findings.append(
                        Finding(
                            "feedback-continuity",
                            display_path,
                            f"Revision '{rev_id}' comment '{cid}' mutated immutable origin rev from '{prev.get('rev')}' ({prev_rev_label}) to '{disp.get('rev')}'.",
                            line=script_line,
                        )
                    )
                if disp.get("artifactId") != prev.get("artifactId"):
                    findings.append(
                        Finding(
                            "feedback-continuity",
                            display_path,
                            f"Revision '{rev_id}' comment '{cid}' mutated immutable artifactId from '{prev.get('artifactId')}' ({prev_rev_label}) to '{disp.get('artifactId')}'.",
                            line=script_line,
                        )
                    )
                if disp.get("intent") != prev.get("intent"):
                    findings.append(
                        Finding(
                            "feedback-continuity",
                            display_path,
                            f"Revision '{rev_id}' comment '{cid}' mutated immutable intent from '{prev.get('intent')}' ({prev_rev_label}) to '{disp.get('intent')}'.",
                            line=script_line,
                        )
                    )
                prev_req = prev.get("requestText") if isinstance(prev.get("requestText"), str) else ""
                curr_req = disp.get("requestText") if isinstance(disp.get("requestText"), str) else ""
                if curr_req != prev_req:
                    findings.append(
                        Finding(
                            "feedback-continuity",
                            display_path,
                            f"Revision '{rev_id}' comment '{cid}' mutated immutable requestText from {prev_req!r} ({prev_rev_label}) to {curr_req!r}.",
                            line=script_line,
                        )
                    )
                prev_quote = prev.get("quote") if isinstance(prev.get("quote"), str) else ""
                curr_quote = disp.get("quote") if isinstance(disp.get("quote"), str) else ""
                if curr_quote != prev_quote:
                    findings.append(
                        Finding(
                            "feedback-continuity",
                            display_path,
                            f"Revision '{rev_id}' comment '{cid}' mutated immutable quote from {prev_quote!r} ({prev_rev_label}) to {curr_quote!r}.",
                            line=script_line,
                        )
                    )
                if disp.get("targetId") != prev.get("targetId"):
                    re_anchor_explicit = disp.get("reAnchorNeeded") is True
                    quote_preserved = bool(prev_quote.strip()) and curr_quote == prev_quote
                    if not (re_anchor_explicit and quote_preserved):
                        findings.append(
                            Finding(
                                "feedback-continuity",
                                display_path,
                                f"Revision '{rev_id}' comment '{cid}' mutated targetId from '{prev.get('targetId')}' to '{disp.get('targetId')}' without reAnchorNeeded=true and preserved original quote.",
                                line=script_line,
                            )
                        )

        # Ensure prior revision comments are preserved into the next revision
        if prior_comments:
            dropped = sorted(set(prior_comments.keys()) - set(current_comments.keys()))
            if dropped:
                findings.append(
                    Finding(
                        "feedback-continuity",
                        display_path,
                        f"Revision '{rev_id}' dropped prior comments from '{prior_rev_id}': {', '.join(dropped)}",
                        line=script_line,
                    )
                )
        for cid, disp in current_comments.items():
            if cid not in prior_comments:
                prior_comments[cid] = {
                    "rev": disp.get("rev"),
                    "artifactId": disp.get("artifactId"),
                    "targetId": disp.get("targetId"),
                    "quote": disp.get("quote"),
                    "intent": disp.get("intent"),
                    "requestText": disp.get("requestText"),
                    "_seenInRev": rev_id,
                }
        prior_rev_id = rev_id


def _check_brand_icon_ref(
    val: Any,
    context: str,
    owner_page_id: str,
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    if not isinstance(val, str) or not val.strip():
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"{context} field 'brandIcon' must be a non-empty string when provided (got {val!r}).",
                line=script_line,
            )
        )
        return
    trimmed = val.strip()
    sym_id = trimmed[1:] if trimmed.startswith("#") else f"brand-{trimmed}"
    if sym_id not in declared_symbol_ids:
        findings.append(
            Finding(
                "svg-sprite",
                display_path,
                f"{context} references undeclared SVG symbol '#{sym_id}'.",
                line=script_line,
            )
        )
    elif sym_id.startswith("brand-"):
        pages_using_brand_icons.add(owner_page_id)


def _validate_task_graph(
    graph: Any,
    rev_id: str,
    owner_page_id: str,
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    if not isinstance(graph, dict):
        findings.append(
            Finding(
                "targets-and-dag",
                display_path,
                f"Revision '{rev_id}' task-graph section missing 'graph' object.",
                line=script_line,
            )
        )
        return

    graph_id = str(graph.get("graphId", "<unnamed>"))
    tasks = graph.get("tasks", [])
    if not isinstance(tasks, list):
        findings.append(
            Finding(
                "targets-and-dag",
                display_path,
                f"Revision '{rev_id}' task-graph '{graph_id}' 'tasks' must be a list.",
                line=script_line,
            )
        )
        return

    task_ids: list[str] = []
    deps_map: dict[str, list[str]] = {}
    seen_tasks: set[str] = set()

    for t in tasks:
        if not isinstance(t, dict):
            continue
        tid = t.get("taskId")
        if not isinstance(tid, str) or not tid.strip():
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' task-graph '{graph_id}' contains task without 'taskId'.",
                    line=script_line,
                )
            )
            continue
        if tid in seen_tasks:
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' task-graph '{graph_id}' has duplicate taskId '{tid}'.",
                    line=script_line,
                )
            )
        seen_tasks.add(tid)
        task_ids.append(tid)
        if "brandIcon" in t and t["brandIcon"] is not None:
            _check_brand_icon_ref(
                t["brandIcon"],
                f"Revision '{rev_id}' task-graph '{graph_id}' task '{tid}'",
                owner_page_id,
                declared_symbol_ids,
                pages_using_brand_icons,
                display_path,
                script_line,
                findings,
            )
        raw_deps = t.get("dependsOn", [])
        deps_map[tid] = [d for d in raw_deps if isinstance(d, str)] if isinstance(raw_deps, list) else []

    for tid, deps in deps_map.items():
        for dep in deps:
            if dep not in seen_tasks:
                findings.append(
                    Finding(
                        "targets-and-dag",
                        display_path,
                        f"Revision '{rev_id}' task-graph '{graph_id}' task '{tid}' depends on unknown taskId '{dep}'.",
                        line=script_line,
                    )
                )

    cycle = _detect_dag_cycle(task_ids, deps_map)
    if cycle is not None:
        findings.append(
            Finding(
                "targets-and-dag",
                display_path,
                f"Cycle detected in Plan DAG '{graph_id}' (rev '{rev_id}'): {' -> '.join(cycle)}",
                line=script_line,
            )
        )


def _parse_verification_counts(
    raw: Any,
    context: str,
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> dict[str, int] | None:
    if not isinstance(raw, dict):
        findings.append(
            Finding(
                "verification-consistency",
                display_path,
                f"{context} 'counts' must be an object with integer keys {list(COUNT_KEYS)}.",
                line=script_line,
            )
        )
        return None

    unknown = sorted(set(raw.keys()) - set(COUNT_KEYS))
    if unknown:
        findings.append(
            Finding(
                "verification-consistency",
                display_path,
                f"{context} contains unknown verification count key(s): {', '.join(unknown)}.",
                line=script_line,
            )
        )

    parsed: dict[str, int] = {}
    valid = True
    for k in COUNT_KEYS:
        val = raw.get(k, 0)
        if isinstance(val, bool) or not isinstance(val, int) or val < 0:
            findings.append(
                Finding(
                    "verification-consistency",
                    display_path,
                    f"{context} count '{k}' must be a non-negative integer (got {val!r}).",
                    line=script_line,
                )
            )
            valid = False
        else:
            parsed[k] = val

    if not valid:
        return None

    executed_sum = parsed["passed"] + parsed["failed"] + parsed["inconclusive"]
    if parsed["executed"] != executed_sum:
        findings.append(
            Finding(
                "verification-consistency",
                display_path,
                f"{context} has inconsistent counts: executed={parsed['executed']} != passed({parsed['passed']}) + failed({parsed['failed']}) + inconclusive({parsed['inconclusive']}).",
                line=script_line,
            )
        )

    return parsed


def _evidence_claims_not_run(evidence: str) -> bool:
    if not evidence.strip():
        return False
    return bool(
        EVIDENCE_NOT_RUN_CAPS_RE.search(evidence)
        or EVIDENCE_NOT_RUN_PHRASE_RE.search(evidence)
        or EVIDENCE_NOT_RUN_NONZERO_RE.search(evidence)
    )


def _validate_ledger(
    ledger: Any,
    rev_id: str,
    rev_commit: str,
    owner_page_id: str,
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> list[dict[str, int]]:
    quantified_rows: list[dict[str, int]] = []
    if not isinstance(ledger, dict):
        return quantified_rows
    ledger_id = str(ledger.get("ledgerId", "<unnamed>"))
    variant = ledger.get("variant")
    ledger_commit = str(ledger.get("subjectCommit") or "").strip()
    ledger_explicitly_stale = ledger.get("stale") is True
    rows = ledger.get("rows", [])
    if not isinstance(rows, list):
        return quantified_rows

    if (
        variant == "verification"
        and ledger_commit
        and rev_commit
        and ledger_commit != rev_commit
        and not ledger_explicitly_stale
        and len(rows) == 0
    ):
        findings.append(
            Finding(
                "commit-staleness",
                display_path,
                f"Revision '{rev_id}' verification ledger '{ledger_id}' subjectCommit '{ledger_commit}' disagrees with rev.commit '{rev_commit}' without explicit stale marking.",
                line=script_line,
            )
        )

    seen_rows: set[str] = set()
    for row in rows:
        if not isinstance(row, dict):
            continue
        rid = str(row.get("rowId", "<missing>"))
        if rid in seen_rows:
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' ledger '{ledger_id}' has duplicate rowId '{rid}'.",
                    line=script_line,
                )
            )
        seen_rows.add(rid)

        if "brandIcon" in row and row["brandIcon"] is not None:
            _check_brand_icon_ref(
                row["brandIcon"],
                f"Revision '{rev_id}' ledger '{ledger_id}' row '{rid}'",
                owner_page_id,
                declared_symbol_ids,
                pages_using_brand_icons,
                display_path,
                script_line,
                findings,
            )

        if variant == "verification":
            status = row.get("status")
            if status not in STRICT_CHECK_STATUSES:
                findings.append(
                    Finding(
                        "status-enum",
                        display_path,
                        f"Revision '{rev_id}' verification check '{rid}' has invalid status '{status}' (must be one of {sorted(STRICT_CHECK_STATUSES)}).",
                        line=script_line,
                    )
                )

            row_explicitly_stale = (
                status == "stale-needs-rerun"
                or row.get("stale") is True
                or ledger_explicitly_stale
            )
            row_commit = str(row.get("commit") or "").strip()
            if rev_commit and ledger_commit and ledger_commit != rev_commit and not row_explicitly_stale:
                findings.append(
                    Finding(
                        "commit-staleness",
                        display_path,
                        f"Revision '{rev_id}' verification ledger '{ledger_id}' row '{rid}' has ledger subjectCommit '{ledger_commit}' != rev.commit '{rev_commit}' without explicit stale-needs-rerun status.",
                        line=script_line,
                    )
                )
            elif rev_commit and row_commit and row_commit != rev_commit and not row_explicitly_stale:
                findings.append(
                    Finding(
                        "commit-staleness",
                        display_path,
                        f"Revision '{rev_id}' verification check '{rid}' commit '{row_commit}' disagrees with rev.commit '{rev_commit}' without explicit stale-needs-rerun status.",
                        line=script_line,
                    )
                )

            evidence = str(row.get("evidence") or "")
            if status == "passed" and _evidence_claims_not_run(evidence):
                findings.append(
                    Finding(
                        "verification-consistency",
                        display_path,
                        f"Revision '{rev_id}' verification check '{rid}' claims status 'passed' while evidence indicates NOT RUN ({evidence!r}).",
                        line=script_line,
                    )
                )

            if "counts" in row and row["counts"] is not None:
                counts = _parse_verification_counts(
                    row["counts"],
                    f"Revision '{rev_id}' verification check '{rid}'",
                    display_path,
                    script_line,
                    findings,
                )
                if counts is not None:
                    quantified_rows.append(counts)
                    if status == "passed":
                        if counts["failed"] > 0:
                            findings.append(
                                Finding(
                                    "verification-consistency",
                                    display_path,
                                    f"Revision '{rev_id}' verification check '{rid}' claims status 'passed' with failed={counts['failed']}.",
                                    line=script_line,
                                )
                            )
                        if counts["inconclusive"] > 0:
                            findings.append(
                                Finding(
                                    "verification-consistency",
                                    display_path,
                                    f"Revision '{rev_id}' verification check '{rid}' claims status 'passed' with inconclusive={counts['inconclusive']}.",
                                    line=script_line,
                                )
                            )
                        if counts["notRun"] > 0:
                            findings.append(
                                Finding(
                                    "verification-consistency",
                                    display_path,
                                    f"Revision '{rev_id}' verification check '{rid}' claims status 'passed' with notRun={counts['notRun']} (executed={counts['executed']}).",
                                    line=script_line,
                                )
                            )
                        elif counts["executed"] == 0:
                            findings.append(
                                Finding(
                                    "verification-consistency",
                                    display_path,
                                    f"Revision '{rev_id}' verification check '{rid}' claims status 'passed' with executed=0.",
                                    line=script_line,
                                )
                            )
                    elif status == "not run":
                        if counts["executed"] > 0:
                            findings.append(
                                Finding(
                                    "verification-consistency",
                                    display_path,
                                    f"Revision '{rev_id}' verification check '{rid}' claims status 'not run' with executed={counts['executed']}.",
                                    line=script_line,
                                )
                            )
                    elif status == "failed":
                        if counts["failed"] == 0:
                            findings.append(
                                Finding(
                                    "verification-consistency",
                                    display_path,
                                    f"Revision '{rev_id}' verification check '{rid}' claims status 'failed' with failed=0.",
                                    line=script_line,
                                )
                            )
                    elif status == "inconclusive":
                        if counts["failed"] > 0:
                            findings.append(
                                Finding(
                                    "verification-consistency",
                                    display_path,
                                    f"Revision '{rev_id}' verification check '{rid}' claims status 'inconclusive' while failed={counts['failed']} > 0.",
                                    line=script_line,
                                )
                            )

    return quantified_rows


def _validate_review_verdicts(
    section: dict[str, Any],
    rev_id: str,
    rev_commit: str,
    owner_page_id: str,
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    sec_commit = str(section.get("subjectCommit") or "").strip()
    verdicts = section.get("verdicts", [])
    if not isinstance(verdicts, list):
        return
    for verdict in verdicts:
        if not isinstance(verdict, dict):
            continue
        vid = str(verdict.get("verdictId", "<unnamed>"))
        if "brandIcon" in verdict and verdict["brandIcon"] is not None:
            _check_brand_icon_ref(
                verdict["brandIcon"],
                f"Revision '{rev_id}' review verdict '{vid}'",
                owner_page_id,
                declared_symbol_ids,
                pages_using_brand_icons,
                display_path,
                script_line,
                findings,
            )
        v_commit = str(verdict.get("subjectCommit") or "").strip()
        explicitly_stale = (
            verdict.get("verdict") == "stale-needs-rerun"
            or verdict.get("stale") is True
            or verdict.get("status") == "stale-needs-rerun"
        )
        if rev_commit and sec_commit and sec_commit != rev_commit and not explicitly_stale:
            findings.append(
                Finding(
                    "commit-staleness",
                    display_path,
                    f"Revision '{rev_id}' review verdict '{vid}' section subjectCommit '{sec_commit}' disagrees with rev.commit '{rev_commit}' without explicit stale marking.",
                    line=script_line,
                )
            )
        elif rev_commit and v_commit and v_commit != rev_commit and not explicitly_stale:
            findings.append(
                Finding(
                    "commit-staleness",
                    display_path,
                    f"Revision '{rev_id}' review verdict '{vid}' subjectCommit '{v_commit}' disagrees with rev.commit '{rev_commit}' without explicit stale marking.",
                    line=script_line,
                )
            )


def _validate_summary_strip(
    strip: Any,
    context: str,
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    if not isinstance(strip, list):
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"{context} must be an array of summary strip clusters.",
                line=script_line,
            )
        )
        return
    for idx, cluster in enumerate(strip):
        if not isinstance(cluster, dict):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"{context}[{idx}] must be an object.",
                    line=script_line,
                )
            )
            continue
        if not isinstance(cluster.get("label"), str) or not str(cluster.get("label")).strip():
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"{context}[{idx}] missing non-empty string 'label'.",
                    line=script_line,
                )
            )
        sev_lvl = cluster.get("severityLevel")
        if sev_lvl is not None and (isinstance(sev_lvl, bool) or sev_lvl not in (1, 2, 3)):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"{context}[{idx}] severityLevel must be 1, 2, or 3 (got {sev_lvl!r}).",
                    line=script_line,
                )
            )
        items = cluster.get("items")
        if items is not None:
            if not isinstance(items, list):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"{context}[{idx}].items must be an array.",
                        line=script_line,
                    )
                )
            else:
                for i_idx, item in enumerate(items):
                    if not isinstance(item, dict):
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"{context}[{idx}].items[{i_idx}] must be an object.",
                                line=script_line,
                            )
                        )
                        continue
                    if not isinstance(item.get("label"), str) or not str(item.get("label")).strip():
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"{context}[{idx}].items[{i_idx}] missing non-empty string 'label'.",
                                line=script_line,
                            )
                        )
                    val = item.get("value")
                    if isinstance(val, bool) or not isinstance(val, (str, int, float)):
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"{context}[{idx}].items[{i_idx}] missing string or numeric 'value'.",
                                line=script_line,
                            )
                        )
                    i_sev = item.get("severityLevel")
                    if i_sev is not None and (isinstance(i_sev, bool) or i_sev not in (1, 2, 3)):
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"{context}[{idx}].items[{i_idx}] severityLevel must be 1, 2, or 3 (got {i_sev!r}).",
                                line=script_line,
                            )
                        )


def _validate_sheet_index(
    section: dict[str, Any],
    rev_id: str,
    owner_page_id: str,
    page_ids: set[str],
    page_kinds: dict[str, str],
    page_numbered_sheets: dict[str, list[str]],
    targets: dict[str, Any],
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    sec_id = str(section.get("id", "<unnamed>"))
    raw_index = section.get("index")
    groups: Any = None
    if raw_index is not None:
        if not isinstance(raw_index, dict):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' sheet-index section '{sec_id}' 'index' must be an object.",
                    line=script_line,
                )
            )
            return
        groups = raw_index.get("groups")
    elif "groups" in section:
        groups = section.get("groups")

    if groups is None:
        return
    if not isinstance(groups, list):
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"Revision '{rev_id}' sheet-index section '{sec_id}' 'groups' must be an array.",
                line=script_line,
            )
        )
        return

    def _check_present_tid(obj: dict[str, Any], ctx: str) -> None:
        if "targetId" not in obj:
            return
        tid = obj["targetId"]
        if not isinstance(tid, str) or not tid.strip():
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' sheet-index '{sec_id}' {ctx} has malformed targetId {tid!r} (must be a non-empty registered string).",
                    line=script_line,
                )
            )
        elif tid not in targets:
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' sheet-index '{sec_id}' {ctx} references unregistered targetId '{tid}'.",
                    line=script_line,
                )
            )

    def _check_chip_targets(chips: Any, ctx: str) -> None:
        if not isinstance(chips, list):
            return
        for c_idx, chip in enumerate(chips):
            if not isinstance(chip, dict):
                continue
            _check_present_tid(chip, f"{ctx} issueChips[{c_idx}]")

    indexed_page_ids: set[str] = set()

    for g_idx, group in enumerate(groups):
        if not isinstance(group, dict):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' sheet-index '{sec_id}' groups[{g_idx}] must be an object.",
                    line=script_line,
                )
            )
            continue
        if not isinstance(group.get("label"), str) or not str(group.get("label")).strip():
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' sheet-index '{sec_id}' groups[{g_idx}] missing non-empty 'label'.",
                    line=script_line,
                )
            )
        entries = group.get("entries") if "entries" in group else group.get("pages", [])
        if not isinstance(entries, list):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' sheet-index '{sec_id}' groups[{g_idx}] 'entries' must be an array.",
                    line=script_line,
                )
            )
            continue
        for e_idx, entry in enumerate(entries):
            if not isinstance(entry, dict):
                continue
            epage = entry.get("pageId")
            if not isinstance(epage, str) or epage not in page_ids:
                findings.append(
                    Finding(
                        "targets-and-dag",
                        display_path,
                        f"Revision '{rev_id}' page '{owner_page_id}' sheet-index '{sec_id}' groups[{g_idx}].entries[{e_idx}] references unknown pageId '{epage}'.",
                        line=script_line,
                    )
                )
            readiness = entry.get("readiness")
            if readiness is not None and readiness not in VALID_SHEET_READINESS:
                findings.append(
                    Finding(
                        "status-enum",
                        display_path,
                        f"Revision '{rev_id}' sheet-index '{sec_id}' entry '{epage}' has invalid readiness '{readiness}' (expected {sorted(VALID_SHEET_READINESS)}).",
                        line=script_line,
                    )
                )
            _check_present_tid(entry, f"entry '{epage}'")
            _check_chip_targets(entry.get("issueChips"), f"entry '{epage}'")
            if "brandIcons" in entry and entry["brandIcons"] is not None:
                b_icons = entry["brandIcons"]
                if not isinstance(b_icons, list):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' sheet-index '{sec_id}' entry '{epage}' field 'brandIcons' must be an array of strings.",
                            line=script_line,
                        )
                    )
                else:
                    for bi_idx, bi_val in enumerate(b_icons):
                        _check_brand_icon_ref(
                            bi_val,
                            f"Revision '{rev_id}' sheet-index '{sec_id}' entry '{epage}' brandIcons[{bi_idx}]",
                            owner_page_id,
                            declared_symbol_ids,
                            pages_using_brand_icons,
                            display_path,
                            script_line,
                            findings,
                        )

            sec_refs = entry.get("sections") if "sections" in entry else entry.get("sheets")
            indexed_sheet_nos: set[str] = set()
            if isinstance(sec_refs, list):
                for s_idx, sref in enumerate(sec_refs):
                    if not isinstance(sref, dict):
                        continue
                    sno = sref.get("sheetNo")
                    if isinstance(sno, str) and sno.strip():
                        indexed_sheet_nos.add(sno.strip())
                    _check_present_tid(sref, f"entry '{epage}' section '{sno or s_idx}'")
                    _check_chip_targets(
                        sref.get("issueChips"), f"entry '{epage}' section '{sno or s_idx}'"
                    )

            if isinstance(epage, str) and epage in page_ids:
                indexed_page_ids.add(epage)
            if isinstance(epage, str) and epage in page_numbered_sheets:
                actual_snos = page_numbered_sheets[epage]
                missing_snos = [s for s in actual_snos if s not in indexed_sheet_nos]
                if missing_snos:
                    findings.append(
                        Finding(
                            "targets-and-dag",
                            display_path,
                            f"Revision '{rev_id}' sheet-index '{sec_id}' entry for page '{epage}' omits numbered sheet(s): {', '.join(missing_snos)}.",
                            line=script_line,
                        )
                    )

    # Verify every non-overview page with at least one numbered sheetNo is represented in the Sheet Index
    for pid, snos in page_numbered_sheets.items():
        if not snos:
            continue
        if page_kinds.get(pid) == "overview":
            continue
        if pid not in indexed_page_ids:
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' sheet-index '{sec_id}' omits page '{pid}' with numbered sheet(s): {', '.join(snos)}.",
                    line=script_line,
                )
            )


def _validate_revision_target_refs(
    rev: dict[str, Any],
    rev_id: str,
    targets: dict[str, Any],
    page_kinds: dict[str, str],
    discussion_gate_targets: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    """Verify every declared targetId on sections, decisions, deltas, summary strips, rows & tasks exists in revision.targets."""

    def check_obj_tid(obj: dict[str, Any], context: str) -> None:
        if "targetId" not in obj:
            return
        tid = obj["targetId"]
        if not isinstance(tid, str) or not tid.strip():
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' {context} has malformed targetId {tid!r} (must be a non-empty registered string).",
                    line=script_line,
                )
            )
        elif tid not in targets:
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' {context} references unregistered targetId '{tid}'.",
                    line=script_line,
                )
            )

    def check_strip(strip: Any, ctx: str) -> None:
        if not isinstance(strip, list):
            return
        for idx, cl in enumerate(strip):
            if not isinstance(cl, dict):
                continue
            check_obj_tid(cl, f"{ctx}[{idx}]")
            items = cl.get("items")
            if isinstance(items, list):
                for i_idx, item in enumerate(items):
                    if isinstance(item, dict):
                        check_obj_tid(item, f"{ctx}[{idx}].items[{i_idx}]")

    summary = rev.get("summary")
    if isinstance(summary, dict):
        for list_key in ("delta", "highlights", "readiness"):
            items = summary.get(list_key)
            if isinstance(items, list):
                for idx, item in enumerate(items):
                    if isinstance(item, dict):
                        check_obj_tid(item, f"summary.{list_key}[{idx}]")

    pages = rev.get("pages")
    if not isinstance(pages, list):
        return
    for page in pages:
        if not isinstance(page, dict):
            continue
        pid = str(page.get("pageId", "<unnamed>"))
        check_strip(page.get("summaryStrip"), f"page '{pid}' summaryStrip")

        sections = page.get("sections")
        if not isinstance(sections, list):
            continue
        for sec in sections:
            if not isinstance(sec, dict):
                continue
            sec_id = str(sec.get("id", "<unnamed>"))
            sec_kind = sec.get("kind")
            check_obj_tid(sec, f"page '{pid}' section '{sec_id}'")
            check_strip(sec.get("summaryStrip"), f"section '{sec_id}' summaryStrip")

            if "decisionRefs" in sec and sec["decisionRefs"] is not None:
                drefs = sec["decisionRefs"]
                if not isinstance(drefs, list):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' page '{pid}' section '{sec_id}' field 'decisionRefs' must be an array.",
                            line=script_line,
                        )
                    )
                else:
                    for dr_idx, dref in enumerate(drefs):
                        if not isinstance(dref, dict):
                            findings.append(
                                Finding(
                                    "snapshot-schema",
                                    display_path,
                                    f"Revision '{rev_id}' page '{pid}' section '{sec_id}' decisionRefs[{dr_idx}] must be an object.",
                                    line=script_line,
                                )
                            )
                            continue
                        for req_f in ("code", "label"):
                            if not isinstance(dref.get(req_f), str) or not str(dref.get(req_f)).strip():
                                findings.append(
                                    Finding(
                                        "snapshot-schema",
                                        display_path,
                                        f"Revision '{rev_id}' page '{pid}' section '{sec_id}' decisionRefs[{dr_idx}] missing non-empty '{req_f}'.",
                                        line=script_line,
                                    )
                                )
                        dr_tid = dref.get("targetId")
                        if not isinstance(dr_tid, str) or not dr_tid.strip():
                            findings.append(
                                Finding(
                                    "targets-and-dag",
                                    display_path,
                                    f"Revision '{rev_id}' page '{pid}' section '{sec_id}' decisionRefs[{dr_idx}] has malformed targetId {dr_tid!r}.",
                                    line=script_line,
                                )
                            )
                        elif dr_tid not in targets:
                            findings.append(
                                Finding(
                                    "targets-and-dag",
                                    display_path,
                                    f"Revision '{rev_id}' page '{pid}' section '{sec_id}' decisionRefs[{dr_idx}] references unregistered targetId '{dr_tid}'.",
                                    line=script_line,
                                )
                            )
                        else:
                            t_rec = targets.get(dr_tid)
                            if not isinstance(t_rec, dict):
                                findings.append(
                                    Finding(
                                        "snapshot-schema",
                                        display_path,
                                        f"Revision '{rev_id}' page '{pid}' section '{sec_id}' decisionRefs[{dr_idx}] targetId '{dr_tid}' resolves to a non-object target record ({type(t_rec).__name__}).",
                                        line=script_line,
                                    )
                                )
                            else:
                                t_page = t_rec.get("pageId")
                                t_kind = page_kinds.get(t_page) if isinstance(t_page, str) else None
                                if t_kind != "discussion":
                                    findings.append(
                                        Finding(
                                            "targets-and-dag",
                                            display_path,
                                            f"Revision '{rev_id}' page '{pid}' section '{sec_id}' decisionRefs[{dr_idx}] targetId '{dr_tid}' resolves to page '{t_page}' (kind='{t_kind}'), expected a 'discussion' page.",
                                            line=script_line,
                                        )
                                    )
                                elif dr_tid not in discussion_gate_targets:
                                    findings.append(
                                        Finding(
                                            "targets-and-dag",
                                            display_path,
                                            f"Revision '{rev_id}' page '{pid}' section '{sec_id}' decisionRefs[{dr_idx}] targetId '{dr_tid}' must reference a 'decision-gate' target on a 'discussion' page (not a non-gate section or node).",
                                            line=script_line,
                                        )
                                    )

            def check_diagram_targets(diag: Any, ctx: str) -> None:
                if not isinstance(diag, dict):
                    return
                did = str(diag.get("id", ctx))
                check_obj_tid(diag, f"diagram '{did}'")
                for container in diag.get("containers", []) if isinstance(diag.get("containers"), list) else []:
                    if isinstance(container, dict):
                        cid = str(container.get("id", "<unnamed>"))
                        check_obj_tid(container, f"diagram '{did}' container '{cid}'")
                for node in diag.get("nodes", []) if isinstance(diag.get("nodes"), list) else []:
                    if isinstance(node, dict):
                        nid = str(node.get("id", "<unnamed>"))
                        check_obj_tid(node, f"diagram '{did}' node '{nid}'")
                        for ic in node.get("issueChips", []) if isinstance(node.get("issueChips"), list) else []:
                            if isinstance(ic, dict):
                                ic_id = str(ic.get("id", "<unnamed>"))
                                check_obj_tid(ic, f"diagram '{did}' node '{nid}' issueChip '{ic_id}'")
                for edge in diag.get("edges", []) if isinstance(diag.get("edges"), list) else []:
                    if isinstance(edge, dict):
                        eid = str(edge.get("id", "<unnamed>"))
                        check_obj_tid(edge, f"diagram '{did}' edge '{eid}'")

            if sec_kind == "figure":
                check_diagram_targets(sec.get("diagram"), sec_id)
            elif sec_kind == "decision-gate":
                gate = sec.get("gate")
                if isinstance(gate, dict):
                    gid = str(gate.get("gateId", sec_id))
                    check_obj_tid(gate, f"decision gate '{gid}'")
                    opts = gate.get("options")
                    if isinstance(opts, list):
                        for opt in opts:
                            if isinstance(opt, dict):
                                oid = str(opt.get("optionId") or opt.get("id") or "<unnamed>")
                                check_obj_tid(opt, f"decision gate '{gid}' option '{oid}'")
                    aff_refs = gate.get("affectedRefs")
                    if isinstance(aff_refs, list):
                        for ar_idx, aref in enumerate(aff_refs):
                            if isinstance(aref, dict):
                                ar_tid = aref.get("targetId")
                                if not isinstance(ar_tid, str) or not ar_tid.strip():
                                    findings.append(
                                        Finding(
                                            "targets-and-dag",
                                            display_path,
                                            f"Revision '{rev_id}' decision gate '{gid}' affectedRefs[{ar_idx}] has malformed targetId {ar_tid!r}.",
                                            line=script_line,
                                        )
                                    )
                                elif ar_tid not in targets:
                                    findings.append(
                                        Finding(
                                            "targets-and-dag",
                                            display_path,
                                            f"Revision '{rev_id}' decision gate '{gid}' affectedRefs[{ar_idx}] references unregistered targetId '{ar_tid}'.",
                                            line=script_line,
                                        )
                                    )
            elif sec_kind == "ledger":
                ledger = sec.get("ledger")
                if isinstance(ledger, dict):
                    lid = str(ledger.get("ledgerId", sec_id))
                    check_obj_tid(ledger, f"ledger '{lid}'")
                    rows = ledger.get("rows")
                    if isinstance(rows, list):
                        for row in rows:
                            if isinstance(row, dict):
                                rid = str(row.get("rowId", "<unnamed>"))
                                check_obj_tid(row, f"ledger '{lid}' row '{rid}'")
            elif sec_kind == "task-graph":
                graph = sec.get("graph")
                if isinstance(graph, dict):
                    gid = str(graph.get("graphId", sec_id))
                    check_obj_tid(graph, f"task-graph '{gid}'")
                    check_diagram_targets(graph.get("diagram"), gid)
                    tasks = graph.get("tasks")
                    if isinstance(tasks, list):
                        for task in tasks:
                            if isinstance(task, dict):
                                tk_id = str(task.get("taskId", "<unnamed>"))
                                check_obj_tid(task, f"task-graph '{gid}' task '{tk_id}'")
            elif sec_kind == "review-verdicts":
                verdicts = sec.get("verdicts")
                if isinstance(verdicts, list):
                    for v in verdicts:
                        if isinstance(v, dict):
                            vid = str(v.get("verdictId", "<unnamed>"))
                            check_obj_tid(v, f"review verdict '{vid}'")


def _validate_inline_svg_css_vars(
    rev: dict[str, Any],
    rev_id: str,
    defined_wb_css_vars: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    """Ensure every var(--wb-*) token referenced inside inline SVG strings is declared in linked CSS."""

    def walk(obj: Any, path_ctx: str) -> None:
        if isinstance(obj, dict):
            for k, v in obj.items():
                if isinstance(v, str) and (k == "svg" or k.endswith("Svg")):
                    missing_vars: list[str] = []
                    seen_missing: set[str] = set()
                    for var_name in CSS_WB_VAR_REF_RE.findall(v):
                        if var_name not in defined_wb_css_vars and var_name not in seen_missing:
                            seen_missing.add(var_name)
                            missing_vars.append(var_name)
                    for var_name in missing_vars:
                        findings.append(
                            Finding(
                                "svg-css-vars",
                                display_path,
                                f"Revision '{rev_id}' {path_ctx}.{k} inline SVG references undefined CSS custom property '{var_name}' (not declared in linked CSS).",
                                line=script_line,
                            )
                        )
                elif isinstance(v, (dict, list)):
                    walk(v, f"{path_ctx}.{k}")
        elif isinstance(obj, list):
            for idx, item in enumerate(obj):
                if isinstance(item, (dict, list)):
                    walk(item, f"{path_ctx}[{idx}]")

    pages = rev.get("pages")
    if isinstance(pages, list):
        walk(pages, "pages")


def _validate_step_strip(
    strip: Any,
    context: str,
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    if not isinstance(strip, list):
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"{context} stepStrip must be an array.",
                line=script_line,
            )
        )
        return
    for idx, item in enumerate(strip):
        if not isinstance(item, dict):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"{context} stepStrip[{idx}] must be an object.",
                    line=script_line,
                )
            )
            continue
        if not isinstance(item.get("num"), str) or not str(item.get("num")).strip():
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"{context} stepStrip[{idx}] missing non-empty string 'num'.",
                    line=script_line,
                )
            )
        if not isinstance(item.get("title"), str) or not str(item.get("title")).strip():
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"{context} stepStrip[{idx}] missing non-empty string 'title'.",
                    line=script_line,
                )
            )


def _validate_decision_gate(
    gate: Any,
    rev_id: str,
    owner_page_id: str,
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    if not isinstance(gate, dict):
        return
    gid = str(gate.get("gateId", "<unnamed>"))
    disp = gate.get("disposition")
    if disp not in VALID_DECISION_DISPOSITIONS:
        findings.append(
            Finding(
                "status-enum",
                display_path,
                f"Revision '{rev_id}' decision gate '{gid}' has invalid disposition '{disp}' (expected {sorted(VALID_DECISION_DISPOSITIONS)}).",
                line=script_line,
            )
        )
    def _js_strip(text: str) -> str:
        return re.sub(r"^[\s\ufeff]+|[\s\ufeff]+$", "", text)

    options = gate.get("options", [])
    option_ids: set[str] = set()
    if isinstance(options, list):
        for opt in options:
            if not isinstance(opt, dict):
                continue
            raw_oid = opt.get("optionId") if "optionId" in opt else opt.get("id")
            if isinstance(raw_oid, str):
                stripped_oid = _js_strip(raw_oid)
                if not stripped_oid:
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' option has blank optionId {raw_oid!r}.",
                            line=script_line,
                        )
                    )
                elif raw_oid != stripped_oid:
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' option optionId {raw_oid!r} must not have leading or trailing whitespace.",
                            line=script_line,
                        )
                    )
                else:
                    option_ids.add(raw_oid)
            oid = str(raw_oid or "<unnamed>")
            if "brandIcon" in opt and opt["brandIcon"] is not None:
                _check_brand_icon_ref(
                    opt["brandIcon"],
                    f"Revision '{rev_id}' decision gate '{gid}' option '{oid}'",
                    owner_page_id,
                    declared_symbol_ids,
                    pages_using_brand_icons,
                    display_path,
                    script_line,
                    findings,
                )
            rendered_svg_field = (
                "previewSvg"
                if opt.get("previewSvg") is not None
                else ("optionSvg" if opt.get("optionSvg") is not None else None)
            )
            for svg_field in ("previewSvg", "optionSvg"):
                svg_val = opt.get(svg_field)
                if svg_val is None:
                    continue
                if not isinstance(svg_val, str):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' option '{oid}' field '{svg_field}' must be a string.",
                            line=script_line,
                        )
                    )
                    continue
                for match in USE_HREF_RE.finditer(svg_val):
                    ref = (match.group(1) or match.group(2) or "").strip()
                    if ref.startswith("#"):
                        target_id = ref[1:]
                        if target_id not in declared_symbol_ids:
                            findings.append(
                                Finding(
                                    "svg-sprite",
                                    display_path,
                                    f"Revision '{rev_id}' decision gate '{gid}' option '{oid}' {svg_field} references undeclared SVG symbol '{ref}'.",
                                    line=script_line,
                                )
                            )
                        elif target_id.startswith("brand-") and svg_field == rendered_svg_field:
                            pages_using_brand_icons.add(owner_page_id)

    is_locked_disp = disp in ("locked", "accepted")
    if is_locked_disp and "selectedOptionId" not in gate:
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"Revision '{rev_id}' locked decision gate '{gid}' missing required non-empty 'selectedOptionId'.",
                line=script_line,
            )
        )
    if "selectedOptionId" in gate:
        sel_id = gate["selectedOptionId"]
        if not isinstance(sel_id, str) or not _js_strip(sel_id):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' field 'selectedOptionId' must be a non-empty string when provided (got {sel_id!r}).",
                    line=script_line,
                )
            )
        elif sel_id != _js_strip(sel_id):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' field 'selectedOptionId' {sel_id!r} must not have leading or trailing whitespace.",
                    line=script_line,
                )
            )
        elif sel_id not in option_ids:
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' selectedOptionId '{sel_id}' does not match any optionId in options ({sorted(option_ids)}).",
                    line=script_line,
                )
            )

    if is_locked_disp:
        for req_locked_field in ("rationale", "decisionSource"):
            val = gate.get(req_locked_field)
            if not isinstance(val, str) or not _js_strip(val):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' locked decision gate '{gid}' missing required non-empty '{req_locked_field}'.",
                        line=script_line,
                    )
                )

    if "recommendedOptionId" in gate and gate["recommendedOptionId"] is not None:
        rec_id = gate["recommendedOptionId"]
        if not isinstance(rec_id, str) or not _js_strip(rec_id):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' field 'recommendedOptionId' must be a non-empty string when provided (got {rec_id!r}).",
                    line=script_line,
                )
            )
        elif rec_id != _js_strip(rec_id):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' field 'recommendedOptionId' {rec_id!r} must not have leading or trailing whitespace.",
                    line=script_line,
                )
            )
        elif rec_id not in option_ids:
            findings.append(
                Finding(
                    "targets-and-dag",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' recommendedOptionId '{rec_id}' does not match any optionId in options ({sorted(option_ids)}).",
                    line=script_line,
                )
            )

    if "criteriaMatrix" in gate and gate["criteriaMatrix"] is not None:
        matrix = gate["criteriaMatrix"]
        if not isinstance(matrix, list):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' field 'criteriaMatrix' must be an array.",
                    line=script_line,
                )
            )
        else:
            for c_idx, crow in enumerate(matrix):
                if not isinstance(crow, dict):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' criteriaMatrix[{c_idx}] must be an object.",
                            line=script_line,
                        )
                    )
                    continue
                if not isinstance(crow.get("criterion"), str) or not str(crow.get("criterion")).strip():
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' criteriaMatrix[{c_idx}] missing non-empty 'criterion'.",
                            line=script_line,
                        )
                    )
                if "values" not in crow or not isinstance(crow["values"], dict):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' criteriaMatrix[{c_idx}] must include object field 'values'.",
                            line=script_line,
                        )
                    )
                if "winnerOptionId" in crow and crow["winnerOptionId"] is not None:
                    win_id = crow["winnerOptionId"]
                    if not isinstance(win_id, str) or not _js_strip(win_id):
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"Revision '{rev_id}' decision gate '{gid}' criteriaMatrix[{c_idx}] field 'winnerOptionId' must be a non-empty string when provided (got {win_id!r}).",
                                line=script_line,
                            )
                        )
                    elif win_id != _js_strip(win_id):
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"Revision '{rev_id}' decision gate '{gid}' criteriaMatrix[{c_idx}] field 'winnerOptionId' {win_id!r} must not have leading or trailing whitespace.",
                                line=script_line,
                            )
                        )
                    elif win_id not in option_ids:
                        findings.append(
                            Finding(
                                "targets-and-dag",
                                display_path,
                                f"Revision '{rev_id}' decision gate '{gid}' criteriaMatrix[{c_idx}] winnerOptionId '{win_id}' does not match any optionId in options ({sorted(option_ids)}).",
                                line=script_line,
                            )
                        )

    if "affectedRefs" in gate and gate["affectedRefs"] is not None:
        aff = gate["affectedRefs"]
        if not isinstance(aff, list):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' decision gate '{gid}' field 'affectedRefs' must be an array.",
                    line=script_line,
                )
            )
        else:
            for ar_idx, aref in enumerate(aff):
                if not isinstance(aref, dict):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' affectedRefs[{ar_idx}] must be an object.",
                            line=script_line,
                        )
                    )
                    continue
                if not isinstance(aref.get("label"), str) or not str(aref.get("label")).strip():
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' decision gate '{gid}' affectedRefs[{ar_idx}] missing non-empty 'label'.",
                            line=script_line,
                        )
                    )


def _validate_figure_icons(
    diagram: Any,
    rev_id: str,
    owner_page_id: str,
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    if not isinstance(diagram, dict):
        return
    diag_id = str(diagram.get("id", "<unnamed>"))

    chart_kind = diagram.get("chartKind")
    if chart_kind is not None and chart_kind not in VALID_FIGURE_CHART_KINDS:
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                f"Revision '{rev_id}' diagram '{diag_id}' has invalid chartKind '{chart_kind}' (expected {sorted(VALID_FIGURE_CHART_KINDS)}).",
                line=script_line,
            )
        )

    if "stepStrip" in diagram and diagram["stepStrip"] is not None:
        _validate_step_strip(
            diagram["stepStrip"],
            f"Revision '{rev_id}' diagram '{diag_id}'",
            display_path,
            script_line,
            findings,
        )

    scenarios = diagram.get("scenarios")
    if scenarios is not None:
        if not isinstance(scenarios, list):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' diagram '{diag_id}' 'scenarios' must be an array.",
                    line=script_line,
                )
            )
        else:
            for s_idx, sc in enumerate(scenarios):
                if not isinstance(sc, dict):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' diagram '{diag_id}' scenarios[{s_idx}] must be an object.",
                            line=script_line,
                        )
                    )
                    continue
                if not isinstance(sc.get("id"), str) or not str(sc.get("id")).strip():
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' diagram '{diag_id}' scenarios[{s_idx}] missing non-empty 'id'.",
                            line=script_line,
                        )
                    )
                if not isinstance(sc.get("label"), str) or not str(sc.get("label")).strip():
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' diagram '{diag_id}' scenarios[{s_idx}] missing non-empty 'label'.",
                            line=script_line,
                        )
                    )
                if not isinstance(sc.get("steps"), list):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' diagram '{diag_id}' scenarios[{s_idx}] missing 'steps' array.",
                            line=script_line,
                        )
                    )
                if "stepStrip" in sc and sc["stepStrip"] is not None:
                    _validate_step_strip(
                        sc["stepStrip"],
                        f"Revision '{rev_id}' diagram '{diag_id}' scenarios[{s_idx}]",
                        display_path,
                        script_line,
                        findings,
                    )

    nodes = diagram.get("nodes", [])
    edges = diagram.get("edges", [])
    node_ids: set[str] = {
        str(n["id"])
        for n in (nodes if isinstance(nodes, list) else [])
        if isinstance(n, dict) and isinstance(n.get("id"), str) and str(n.get("id")).strip()
    }
    edge_ids: set[str] = {
        str(e["id"])
        for e in (edges if isinstance(edges, list) else [])
        if isinstance(e, dict) and isinstance(e.get("id"), str) and str(e.get("id")).strip()
    }

    def _validate_step_list(step_list: Any, list_ctx: str) -> None:
        if not isinstance(step_list, list):
            return
        for st_idx, st in enumerate(step_list):
            if not isinstance(st, dict):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' diagram '{diag_id}' {list_ctx}[{st_idx}] must be an object.",
                        line=script_line,
                    )
                )
                continue
            st_label = str(st.get("stepId") or f"{list_ctx}[{st_idx}]")
            for field, valid_ids, id_label in (
                ("activeNodeIds", node_ids, "activeNodeId"),
                ("activeEdgeIds", edge_ids, "activeEdgeId"),
            ):
                raw_ids = st.get(field)
                if not isinstance(raw_ids, list):
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' diagram '{diag_id}' step '{st_label}' field '{field}' must be an array of non-empty strings (got {type(raw_ids).__name__}).",
                            line=script_line,
                        )
                    )
                else:
                    for item_idx, ref_id in enumerate(raw_ids):
                        if not isinstance(ref_id, str) or not ref_id.strip():
                            findings.append(
                                Finding(
                                    "snapshot-schema",
                                    display_path,
                                    f"Revision '{rev_id}' diagram '{diag_id}' step '{st_label}' {field}[{item_idx}] must be a non-empty string.",
                                    line=script_line,
                                )
                            )
                        elif ref_id not in valid_ids:
                            findings.append(
                                Finding(
                                    "targets-and-dag",
                                    display_path,
                                    f"Revision '{rev_id}' diagram '{diag_id}' step '{st_label}' references unknown {id_label} '{ref_id}'.",
                                    line=script_line,
                                )
                            )
            if "packetEdgeId" in st:
                pkt = st["packetEdgeId"]
                if not isinstance(pkt, str) or not pkt.strip():
                    findings.append(
                        Finding(
                            "snapshot-schema",
                            display_path,
                            f"Revision '{rev_id}' diagram '{diag_id}' step '{st_label}' field 'packetEdgeId' must be a non-empty string when provided (got {pkt!r}).",
                            line=script_line,
                        )
                    )
                elif pkt not in edge_ids:
                    findings.append(
                        Finding(
                            "targets-and-dag",
                            display_path,
                            f"Revision '{rev_id}' diagram '{diag_id}' step '{st_label}' references unknown packetEdgeId '{pkt}'.",
                            line=script_line,
                        )
                    )

    if "steps" in diagram and diagram["steps"] is not None:
        if not isinstance(diagram["steps"], list):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' diagram '{diag_id}' field 'steps' must be an array.",
                    line=script_line,
                )
            )
        else:
            _validate_step_list(diagram["steps"], "steps")
    if isinstance(scenarios, list):
        for s_idx, sc in enumerate(scenarios):
            if isinstance(sc, dict):
                sc_label = str(sc.get("id") or f"scenarios[{s_idx}]")
                _validate_step_list(sc.get("steps"), f"scenario '{sc_label}'.steps")

    if not isinstance(nodes, list):
        return
    for node in nodes:
        if not isinstance(node, dict):
            continue
        nid = str(node.get("id", "<unnamed>"))
        for field, prefix in (("brandIcon", "brand-"), ("uiIcon", "wb-ico-")):
            val = node.get(field)
            if isinstance(val, str) and val.strip():
                sym_id = val[1:] if val.startswith("#") else f"{prefix}{val}"
                if sym_id not in declared_symbol_ids:
                    findings.append(
                        Finding(
                            "svg-sprite",
                            display_path,
                            f"Revision '{rev_id}' diagram node '{nid}' references undeclared SVG symbol '#{sym_id}'.",
                            line=script_line,
                        )
                    )
                elif sym_id.startswith("brand-"):
                    pages_using_brand_icons.add(owner_page_id)

        bar_ratio = node.get("barRatio")
        if bar_ratio is not None:
            if isinstance(bar_ratio, bool) or not isinstance(bar_ratio, (int, float)) or not (0 <= float(bar_ratio) <= 1):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' diagram node '{nid}' barRatio must be a number in [0, 1] (got {bar_ratio!r}).",
                        line=script_line,
                    )
                )

        segments = node.get("segments")
        if segments is not None:
            if not isinstance(segments, list):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' diagram node '{nid}' segments must be an array.",
                        line=script_line,
                    )
                )
            else:
                for seg_i, seg in enumerate(segments):
                    if not isinstance(seg, dict):
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"Revision '{rev_id}' diagram node '{nid}' segments[{seg_i}] must be an object.",
                                line=script_line,
                            )
                        )
                        continue
                    sval = seg.get("value")
                    if isinstance(sval, bool) or not isinstance(sval, (int, float)) or float(sval) < 0:
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"Revision '{rev_id}' diagram node '{nid}' segments[{seg_i}] value must be a non-negative number (got {sval!r}).",
                                line=script_line,
                            )
                        )

        step_balloon = node.get("stepBalloon")
        if step_balloon is not None and (
            isinstance(step_balloon, bool) or not isinstance(step_balloon, (str, int))
        ):
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Revision '{rev_id}' diagram node '{nid}' stepBalloon must be a string or integer (got {step_balloon!r}).",
                    line=script_line,
                )
            )

        issue_chips = node.get("issueChips")
        if issue_chips is not None:
            if not isinstance(issue_chips, list):
                findings.append(
                    Finding(
                        "snapshot-schema",
                        display_path,
                        f"Revision '{rev_id}' diagram node '{nid}' issueChips must be an array.",
                        line=script_line,
                    )
                )
            else:
                for ic_i, ic in enumerate(issue_chips):
                    if not isinstance(ic, dict) or not isinstance(ic.get("id"), str) or not str(ic.get("id")).strip():
                        findings.append(
                            Finding(
                                "snapshot-schema",
                                display_path,
                                f"Revision '{rev_id}' diagram node '{nid}' issueChips[{ic_i}] must be an object with non-empty string 'id'.",
                                line=script_line,
                            )
                        )


def _validate_specimen_assets(
    grid: Any,
    rev_id: str,
    owner_page_id: str,
    html_dir: Path,
    declared_symbol_ids: set[str],
    pages_using_brand_icons: set[str],
    display_path: str,
    script_line: int,
    findings: list[Finding],
) -> None:
    if not isinstance(grid, dict):
        return

    def check_image(img_ref: Any, label: str) -> None:
        if not isinstance(img_ref, str) or not img_ref.strip():
            return
        ref = img_ref.strip()
        if EXTERNAL_URL_RE.match(ref):
            findings.append(
                Finding(
                    "no-external-assets",
                    display_path,
                    f"Revision '{rev_id}' specimen '{label}' uses external image URL '{ref}'.",
                    line=script_line,
                )
            )
            return
        if IGNORED_SCHEME_RE.match(ref):
            return
        target = (html_dir / _strip_query_and_hash(ref)).resolve()
        if not target.is_file():
            findings.append(
                Finding(
                    "local-assets",
                    display_path,
                    f"Revision '{rev_id}' specimen '{label}' references missing local asset '{ref}'.",
                    line=script_line,
                )
            )

    for tier in grid.get("tiers", []) if isinstance(grid.get("tiers"), list) else []:
        if not isinstance(tier, dict):
            continue
        for item in tier.get("items", []) if isinstance(tier.get("items"), list) else []:
            if not isinstance(item, dict):
                continue
            check_image(item.get("previewImage"), str(item.get("itemId", "")))
            b_icon = item.get("brandIcon")
            if isinstance(b_icon, str) and b_icon.strip():
                sym_id = b_icon[1:] if b_icon.startswith("#") else f"brand-{b_icon}"
                if sym_id not in declared_symbol_ids:
                    findings.append(
                        Finding(
                            "svg-sprite",
                            display_path,
                            f"Revision '{rev_id}' specimen '{item.get('itemId')}' references undeclared SVG symbol '#{sym_id}'.",
                            line=script_line,
                        )
                    )
                elif sym_id.startswith("brand-"):
                    pages_using_brand_icons.add(owner_page_id)
            for svg_field in ("previewSvg", "preview25DSvg"):
                svg_val = item.get(svg_field)
                if isinstance(svg_val, str):
                    for match in USE_HREF_RE.finditer(svg_val):
                        ref = (match.group(1) or match.group(2) or "").strip()
                        if ref.startswith("#"):
                            target_id = ref[1:]
                            if target_id not in declared_symbol_ids:
                                findings.append(
                                    Finding(
                                        "svg-sprite",
                                        display_path,
                                        f"Revision '{rev_id}' specimen '{item.get('itemId')}' {svg_field} references undeclared SVG symbol '{ref}'.",
                                        line=script_line,
                                    )
                                )
                            elif target_id.startswith("brand-"):
                                pages_using_brand_icons.add(owner_page_id)

    for group in (
        grid.get("runtimeComparisons", [])
        if isinstance(grid.get("runtimeComparisons"), list)
        else []
    ):
        if not isinstance(group, dict):
            continue
        for variant in group.get("variants", []) if isinstance(group.get("variants"), list) else []:
            if not isinstance(variant, dict):
                continue
            check_image(variant.get("previewImage"), str(variant.get("label", "")))


def _check_local_js_file(
    js_path: Path,
    line: int,
    findings: list[Finding],
) -> bool:
    """Validate linked classic local JS and return True if it contains a bootable Workbench engine."""
    js_text = js_path.read_text(encoding="utf-8", errors="replace")
    has_syntax_error = False

    # 1. Static regex check for top-level ESM import/export statements (works without node)
    stripped = JS_BLOCK_COMMENT_RE.sub(lambda m: "\n" * m.group(0).count("\n"), js_text)
    stripped = JS_LINE_COMMENT_RE.sub(r"\1", stripped)
    esm_match = ESM_SYNTAX_RE.search(stripped)
    if esm_match:
        has_syntax_error = True
        match_line = stripped.count("\n", 0, esm_match.start()) + 1
        snippet = esm_match.group(0).strip()
        findings.append(
            Finding(
                "classic-script",
                str(js_path),
                f"Linked local JS contains ESM import/export syntax incompatible with classic <script>: '{snippet}'.",
                line=match_line,
            )
        )

    # 2. Native Node CommonJS/classic parser check when `node` is available on PATH
    node_bin = shutil.which("node")
    if node_bin:
        try:
            proc = subprocess.run(
                [node_bin, "--input-type=commonjs", "--check"],
                input=js_text,
                text=True,
                capture_output=True,
                timeout=15,
                check=False,
            )
        except (OSError, subprocess.SubprocessError):
            proc = None
        if proc is not None and proc.returncode != 0:
            has_syntax_error = True
            err_lines = [ln.strip() for ln in (proc.stderr or proc.stdout).splitlines() if ln.strip()]
            summary = next(
                (ln for ln in err_lines if "SyntaxError" in ln or "Error" in ln),
                err_lines[0] if err_lines else "failed classic JS syntax check",
            )
            findings.append(
                Finding(
                    "classic-script",
                    str(js_path),
                    f"Linked local JS failed `node --input-type=commonjs --check`: {summary}",
                    line=line,
                )
            )

    executable = stripped.strip()
    if has_syntax_error or not executable:
        return False

    # 3. Runtime bootability verification: execute in isolated node:vm sandbox when node is available,
    #    otherwise fall back to executable assignment + #wb-snapshot-data DOM lookup regexes.
    if node_bin:
        try:
            boot_proc = subprocess.run(
                [node_bin, "-e", NODE_ENGINE_BOOT_PROBE],
                input=js_text,
                text=True,
                capture_output=True,
                timeout=15,
                check=False,
            )
        except (OSError, subprocess.SubprocessError):
            boot_proc = None
        if boot_proc is not None:
            return boot_proc.returncode == 0 and "BOOTABLE_ENGINE_OK" in boot_proc.stdout

    return bool(
        ENGINE_ASSIGN_RE.search(executable)
        and ENGINE_SNAPSHOT_LOOKUP_RE.search(executable)
    )


def _check_forbidden_patterns(
    files_to_scan: list[Path],
    compiled_patterns: list[re.Pattern[str]],
    findings: list[Finding],
) -> None:
    if not compiled_patterns:
        return
    for path in files_to_scan:
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        for pat in compiled_patterns:
            for match in pat.finditer(text):
                line = text.count("\n", 0, match.start()) + 1
                findings.append(
                    Finding(
                        "forbid-regex",
                        str(path),
                        f"Matched forbidden pattern /{pat.pattern}/: '{match.group(0)}'",
                        line=line,
                    )
                )


def verify_html_file(
    html_path: Path,
    forbid_patterns: Sequence[re.Pattern[str]] = (),
) -> list[Finding]:
    """Run all Workbench invariants against a single HTML snapshot file."""
    findings: list[Finding] = []
    resolved = html_path.resolve()
    display_path = str(html_path)

    if not resolved.is_file():
        return [Finding("io", display_path, f"File not found: {display_path}")]

    raw_html = resolved.read_text(encoding="utf-8", errors="replace")
    html_dir = resolved.parent

    parser = _WorkbenchHTMLParser()
    parser.feed(raw_html)
    parser.close()

    # 1. Zero <script type="module"> tags
    for line, src in parser.module_scripts:
        findings.append(
            Finding(
                "no-module-scripts",
                display_path,
                f"<script type='module'> is forbidden for file:// portability (src={src}).",
                line=line,
            )
        )

    # 2. Zero external runtime dependencies, classic JS portability & local asset resolution
    checked_css_files: set[Path] = set()
    defined_wb_css_vars: set[str] = set()
    checked_js_files: dict[Path, bool] = {}
    local_text_assets: list[Path] = [resolved]
    local_classic_script_paths: set[Path] = set()
    local_classic_script_count = 0
    existing_classic_js_count = 0
    bootable_classic_engine_count = 0

    for line, src in parser.classic_external_scripts:
        if EXTERNAL_URL_RE.match(src) or IGNORED_SCHEME_RE.match(src):
            continue
        clean_src = _strip_query_and_hash(src)
        if clean_src:
            local_classic_script_count += 1
            local_classic_script_paths.add((html_dir / clean_src).resolve())

    if local_classic_script_count == 0:
        findings.append(
            Finding(
                "classic-script",
                display_path,
                "HTML snapshot must include at least one local classic <script src='...'> engine entry point (zero local classic scripts found).",
            )
        )

    for line, tag, attr, ref in parser.asset_refs:
        if EXTERNAL_URL_RE.match(ref):
            findings.append(
                Finding(
                    "no-external-assets",
                    display_path,
                    f"External runtime asset forbidden in <{tag} {attr}='{ref}'>.",
                    line=line,
                )
            )
            continue
        if IGNORED_SCHEME_RE.match(ref):
            continue
        clean = _strip_query_and_hash(ref)
        if not clean:
            continue
        asset_path = (html_dir / clean).resolve()
        if not asset_path.is_file():
            findings.append(
                Finding(
                    "local-assets",
                    display_path,
                    f"Missing local asset referenced by <{tag} {attr}='{ref}'>.",
                    line=line,
                )
            )
            continue

        suffix = asset_path.suffix.lower()
        if suffix in (".css", ".js", ".json", ".svg", ".txt", ".md"):
            if asset_path not in local_text_assets:
                local_text_assets.append(asset_path)
        if tag == "script":
            if asset_path not in checked_js_files:
                checked_js_files[asset_path] = _check_local_js_file(asset_path, line, findings)
            if asset_path in local_classic_script_paths:
                existing_classic_js_count += 1
                if checked_js_files[asset_path]:
                    bootable_classic_engine_count += 1
        if suffix == ".css" and asset_path not in checked_css_files:
            checked_css_files.add(asset_path)
            _check_css_assets(
                asset_path.read_text(encoding="utf-8", errors="replace"),
                asset_path.parent,
                str(asset_path),
                1,
                findings,
                checked_css_files,
                defined_wb_css_vars,
            )

    if (
        local_classic_script_count > 0
        and existing_classic_js_count > 0
        and bootable_classic_engine_count == 0
    ):
        findings.append(
            Finding(
                "classic-script",
                display_path,
                "Linked local classic <script> entry point is not a bootable Workbench engine (must register callable window.WorkbenchEngine.mount and read #wb-snapshot-data).",
            )
        )

    # Check inline <style> blocks for external @import/url() and local @font-face paths
    for line, style_text in parser.inline_styles:
        _check_css_assets(
            style_text,
            html_dir,
            display_path,
            line,
            findings,
            checked_css_files,
            defined_wb_css_vars,
        )

    # 3. Inline SVG sprite invariants
    html_no_scripts = _strip_scripts_and_styles(raw_html)
    declared_symbol_ids, _all_ids = _check_inline_svgs(
        html_no_scripts, display_path, findings
    )

    # 4. Embedded #wb-snapshot-data JSON schema, DAG, enums & feedback continuity
    if len(parser.snapshot_scripts) == 0:
        findings.append(
            Finding(
                "snapshot-schema",
                display_path,
                "Missing required <script id='wb-snapshot-data' type='application/json'> element.",
            )
        )
    else:
        if len(parser.snapshot_scripts) > 1:
            findings.append(
                Finding(
                    "snapshot-schema",
                    display_path,
                    f"Expected exactly 1 #wb-snapshot-data script, found {len(parser.snapshot_scripts)}.",
                    line=parser.snapshot_scripts[1][0],
                )
            )
        s_line, raw_json = parser.snapshot_scripts[0]
        _validate_snapshot_data(
            raw_json,
            s_line,
            html_dir,
            display_path,
            declared_symbol_ids,
            findings,
            defined_wb_css_vars,
        )

    # 5. Optional --forbid-regex checks across HTML + referenced local text assets
    _check_forbidden_patterns(local_text_assets, list(forbid_patterns), findings)

    return findings


def _expand_targets(paths: Sequence[str]) -> list[Path]:
    result: list[Path] = []
    for raw in paths:
        p = Path(raw)
        if p.is_dir():
            htmls = sorted(p.glob("*.html"))
            result.extend(htmls)
        else:
            result.append(p)
    return result


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="verify_workbench.py",
        description="Verify Workbench HTML snapshots for schema, asset, SVG sprite, DAG, and feedback invariants.",
    )
    parser.add_argument(
        "paths",
        nargs="+",
        metavar="HTML_OR_DIR",
        help="One or more HTML snapshot files (or directories containing *.html files).",
    )
    parser.add_argument(
        "--forbid-regex",
        action="append",
        default=[],
        metavar="PATTERN",
        help="Fail if HTML or any referenced local text asset matches this regex (repeatable).",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit structured JSON verification report to stdout.",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = _build_parser()
    try:
        args = parser.parse_args(argv)
    except SystemExit as exc:
        return int(exc.code) if isinstance(exc.code, int) else 2

    compiled_patterns: list[re.Pattern[str]] = []
    for raw_pat in args.forbid_regex:
        try:
            compiled_patterns.append(re.compile(raw_pat))
        except re.error as exc:
            sys.stderr.write(f"verify_workbench: invalid --forbid-regex '{raw_pat}': {exc}\n")
            return 2

    targets = _expand_targets(args.paths)
    if not targets:
        sys.stderr.write("verify_workbench: no HTML files found in specified paths.\n")
        return 2

    all_findings: list[Finding] = []
    for target in targets:
        all_findings.extend(verify_html_file(target, compiled_patterns))

    ok = len(all_findings) == 0
    report = {
        "tool": "verify_workbench",
        "ok": ok,
        "files": [str(t) for t in targets],
        "errorCount": len(all_findings),
        "findings": [asdict(f) for f in all_findings],
    }

    if args.json:
        sys.stdout.write(json.dumps(report, indent=2) + "\n")
    else:
        for f in all_findings:
            loc = f":{f.line}" if f.line is not None else ""
            sys.stderr.write(f"ERROR [{f.check}] {f.path}{loc} — {f.message}\n")
        status_label = "PASS" if ok else "FAIL"
        sys.stdout.write(
            f"verify_workbench: {status_label} ({len(all_findings)} error(s) across {len(targets)} file(s))\n"
        )

    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
