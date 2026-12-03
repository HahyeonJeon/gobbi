"""Unit tests for the Workbench HTML snapshot verifier (`verify_workbench.py`).

Run from the repository root:
    python3 -m unittest discover -s tests/workbench -t .
"""

from __future__ import annotations

import sys

sys.dont_write_bytecode = True  # never write __pycache__ into the worktree

import io
import json
import re
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPTS_DIR = REPO_ROOT / ".gobbi/projects/gobbi/skills/workbench/scripts"
ENGINE_DIR = REPO_ROOT / ".gobbi/projects/gobbi/skills/workbench/engine"
SCHEMA_MD = REPO_ROOT / ".gobbi/projects/gobbi/skills/workbench/schema.md"
UI_SPRITE = REPO_ROOT / ".gobbi/projects/gobbi/skills/workbench/assets/ui-icons-sprite.svg"
ENGINE_BUNDLE = ENGINE_DIR / "dist/workbench-engine.js"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import verify_workbench as vw  # noqa: E402


def _make_valid_snapshot() -> dict[str, Any]:
    """Build a minimal but complete two-revision (r1 -> r2) Workbench snapshot."""
    page_targets = {
        "overview": {
            "targetId": "overview",
            "pageId": "overview",
            "artifactId": "page-overview",
            "kind": "page",
            "label": "Overview",
        },
        "design-core": {
            "targetId": "design-core",
            "pageId": "design-core",
            "artifactId": "page-design-core",
            "kind": "page",
            "label": "Core Architecture",
        },
        "plan": {
            "targetId": "plan",
            "pageId": "plan",
            "artifactId": "page-plan",
            "kind": "page",
            "label": "Plan",
        },
        "verification": {
            "targetId": "verification",
            "pageId": "verification",
            "artifactId": "page-verification",
            "kind": "page",
            "label": "Verification",
        },
    }

    r1_targets = {
        **page_targets,
        "t-arch-ingest": {
            "targetId": "t-arch-ingest",
            "pageId": "design-core",
            "artifactId": "art-arch-01",
            "kind": "diagram-node",
            "label": "Ingest Pipeline",
            "sourcePath": "src/ingest.py",
            "sourceLine": 14,
            "quote": "Ingest Pipeline",
        },
        "t-legacy-slot": {
            "targetId": "t-legacy-slot",
            "pageId": "design-core",
            "artifactId": "art-arch-01",
            "kind": "diagram-node",
            "label": "Legacy Adapter",
            "sourcePath": "src/legacy.py",
            "sourceLine": 8,
            "quote": "Legacy Adapter",
        },
        "t-task-1": {
            "targetId": "t-task-1",
            "pageId": "plan",
            "artifactId": "art-plan-01",
            "kind": "task",
            "label": "Task 1 · Core Schema",
        },
        "t-task-2": {
            "targetId": "t-task-2",
            "pageId": "plan",
            "artifactId": "art-plan-01",
            "kind": "task",
            "label": "Task 2 · Renderer",
        },
        "t-chk-1": {
            "targetId": "t-chk-1",
            "pageId": "verification",
            "artifactId": "art-ver-01",
            "kind": "check",
            "label": "Unit Suite",
        },
        "t-chk-2": {
            "targetId": "t-chk-2",
            "pageId": "verification",
            "artifactId": "art-ver-01",
            "kind": "check",
            "label": "GPU Bench",
        },
        "t-verdict-1": {
            "targetId": "t-verdict-1",
            "pageId": "verification",
            "artifactId": "art-rev-01",
            "kind": "verdict",
            "label": "Independent Review",
        },
        "t-gate-1": {
            "targetId": "t-gate-1",
            "pageId": "design-core",
            "artifactId": "art-gate-01",
            "kind": "decision-gate",
            "label": "Snapshot Storage",
        },
    }

    r2_targets = {k: v for k, v in r1_targets.items() if k != "t-legacy-slot"}

    def _pages(commit: str) -> list[dict[str, Any]]:
        return [
            {
                "pageId": "overview",
                "kind": "overview",
                "title": "Overview",
                "sections": [{"id": "sec-overview", "title": "Summary", "kind": "overview-summary"}],
            },
            {
                "pageId": "design-core",
                "kind": "design",
                "title": "Core Architecture",
                "productArea": "Strata Core",
                "sections": [
                    {
                        "id": "sec-fig",
                        "title": "System Topology",
                        "kind": "figure",
                        "diagram": {
                            "id": "fig-core",
                            "title": "Core Pipeline",
                            "width": 640,
                            "height": 260,
                            "nodes": [
                                {
                                    "id": "n-ingest",
                                    "label": "Ingest",
                                    "x": 40,
                                    "y": 60,
                                    "w": 180,
                                    "h": 72,
                                    "targetId": "t-arch-ingest",
                                    "brandIcon": "acme",
                                }
                            ],
                            "edges": [],
                        },
                    },
                    {
                        "id": "sec-gate",
                        "title": "Decision Gate",
                        "kind": "decision-gate",
                        "gate": {
                            "gateId": "gate-storage",
                            "targetId": "t-gate-1",
                            "title": "Snapshot Storage",
                            "prompt": "Choose persistence model.",
                            "disposition": "open",
                            "options": [
                                {
                                    "optionId": "opt-a",
                                    "label": "Embedded JSON",
                                    "summary": "Self-contained file:// snapshot.",
                                    "pros": ["Works offline"],
                                    "cons": ["Manual refresh"],
                                    "recommended": True,
                                }
                            ],
                        },
                    },
                ],
            },
            {
                "pageId": "plan",
                "kind": "plan",
                "title": "Plan",
                "sections": [
                    {
                        "id": "sec-dag",
                        "title": "Delivery DAG",
                        "kind": "task-graph",
                        "graph": {
                            "graphId": "dag-main",
                            "title": "Strata Delivery Plan",
                            "milestones": [{"milestoneId": "m1", "label": "M1 Core", "order": 1}],
                            "tasks": [
                                {
                                    "taskId": "task-1",
                                    "targetId": "t-task-1",
                                    "milestoneId": "m1",
                                    "title": "Core Schema",
                                    "status": "done",
                                    "dependsOn": [],
                                },
                                {
                                    "taskId": "task-2",
                                    "targetId": "t-task-2",
                                    "milestoneId": "m1",
                                    "title": "Renderer",
                                    "status": "in-progress",
                                    "dependsOn": ["task-1"],
                                },
                            ],
                        },
                    }
                ],
            },
            {
                "pageId": "verification",
                "kind": "verification",
                "title": "Verification",
                "sections": [
                    {
                        "id": "sec-ver",
                        "title": "Check Matrix",
                        "kind": "ledger",
                        "ledger": {
                            "ledgerId": "ver-checks",
                            "title": "Verification Checks",
                            "variant": "verification",
                            "subjectCommit": commit,
                            "rows": [
                                {
                                    "rowId": "chk-1",
                                    "targetId": "t-chk-1",
                                    "title": "Unit Suite",
                                    "status": "passed",
                                    "commit": commit,
                                    "evidence": "12 passed, 0 failed, 0 not run",
                                    "counts": {
                                        "executed": 12,
                                        "passed": 12,
                                        "failed": 0,
                                        "notRun": 0,
                                        "inconclusive": 0,
                                    },
                                },
                                {
                                    "rowId": "chk-2",
                                    "targetId": "t-chk-2",
                                    "title": "GPU Bench",
                                    "status": "not run",
                                    "commit": commit,
                                    "evidence": "NOT RUN — GPU runner unavailable",
                                    "counts": {
                                        "executed": 0,
                                        "passed": 0,
                                        "failed": 0,
                                        "notRun": 2,
                                        "inconclusive": 0,
                                    },
                                },
                            ],
                        },
                    },
                    {
                        "id": "sec-verdicts",
                        "title": "Review Verdicts",
                        "kind": "review-verdicts",
                        "subjectCommit": commit,
                        "verdicts": [
                            {
                                "verdictId": "v-1",
                                "targetId": "t-verdict-1",
                                "reviewer": "Independent Reviewer",
                                "scope": "Core Snapshot",
                                "verdict": "ACCEPT",
                                "subjectCommit": commit,
                                "summary": "Verified against frozen commit.",
                            }
                        ],
                    },
                ],
            },
        ]

    totals = {
        "executed": 12,
        "passed": 12,
        "failed": 0,
        "notRun": 2,
        "inconclusive": 0,
    }

    return {
        "schemaVersion": "1.0",
        "sessionId": "sess-strata-01",
        "topicId": "topic-core",
        "projectTitle": "Strata Workbench",
        "activeRev": "r2",
        "revisions": [
            {
                "revId": "r1",
                "label": "r1 · Initial Spec",
                "commit": "aaa1111",
                "generatedAt": "2026-12-01T10:00:00Z",
                "summary": {
                    "pinnedGoal": "Ship deterministic Strata pipeline.",
                    "verificationTotals": dict(totals),
                },
                "pages": _pages("aaa1111"),
                "targets": r1_targets,
                "feedbackDispositions": [
                    {
                        "commentId": "cmt-r1-01",
                        "rev": "r1",
                        "artifactId": "art-arch-01",
                        "targetId": "t-arch-ingest",
                        "quote": "Ingest Pipeline",
                        "intent": "change",
                        "requestText": "Clarify retry backoff.",
                        "createdAt": "2026-12-01T10:05:00Z",
                        "disposition": "received",
                    },
                    {
                        "commentId": "cmt-r1-02",
                        "rev": "r1",
                        "artifactId": "art-arch-01",
                        "targetId": "t-legacy-slot",
                        "quote": "Legacy Adapter",
                        "intent": "clarify",
                        "requestText": "Can we remove the legacy adapter?",
                        "createdAt": "2026-12-01T10:06:00Z",
                        "disposition": "received",
                    },
                ],
            },
            {
                "revId": "r2",
                "label": "r2 · Revised Spec",
                "commit": "abc1234",
                "generatedAt": "2026-12-02T12:00:00Z",
                "summary": {
                    "pinnedGoal": "Ship deterministic Strata pipeline.",
                    "verificationTotals": dict(totals),
                },
                "pages": _pages("abc1234"),
                "targets": r2_targets,
                "feedbackDispositions": [
                    {
                        "commentId": "cmt-r1-01",
                        "rev": "r1",
                        "resolvedInRev": "r2",
                        "artifactId": "art-arch-01",
                        "targetId": "t-arch-ingest",
                        "quote": "Ingest Pipeline",
                        "intent": "change",
                        "requestText": "Clarify retry backoff.",
                        "createdAt": "2026-12-01T10:05:00Z",
                        "disposition": "resolved",
                        "resolutionNote": "Added exponential backoff cap to ingest spec.",
                        "evidenceRef": "src/ingest.py:42",
                    },
                    {
                        "commentId": "cmt-r1-02",
                        "rev": "r1",
                        "resolvedInRev": "r2",
                        "artifactId": "art-arch-01",
                        "targetId": "t-legacy-slot",
                        "quote": "Legacy Adapter",
                        "intent": "clarify",
                        "requestText": "Can we remove the legacy adapter?",
                        "createdAt": "2026-12-01T10:06:00Z",
                        "disposition": "resolved",
                        "reAnchorNeeded": True,
                        "resolutionNote": "Removed legacy adapter in r2.",
                    },
                ],
            },
        ],
    }


DEFAULT_BOOTABLE_JS_STUB = (
    "(() => {\n"
    "  function mount() { return null; }\n"
    '  function bootFromDocument() { return document.getElementById("wb-snapshot-data"); }\n'
    "  window.WorkbenchEngine = { mount: mount, bootFromDocument: bootFromDocument };\n"
    "})();\n"
)


def _write_fixture(
    root: Path,
    *,
    snapshot_json: str | None = None,
    head_extra: str = "",
    body_extra: str = "",
    svg_sprite: str | None = None,
    css_text: str | None = None,
    js_text: str | None = None,
    create_font: bool = True,
    create_js: bool = True,
    include_engine_script_tag: bool = True,
    include_snapshot_tag: bool = True,
    icon_href: str = "#wb-ico-home",
) -> Path:
    """Create a fresh self-contained Workbench HTML snapshot in `root`."""
    assets = root / "assets"
    fonts = assets / "fonts"
    fonts.mkdir(parents=True, exist_ok=True)

    if create_font:
        (fonts / "inter.woff2").write_bytes(b"wOF2-dummy-font")

    if css_text is None:
        css_text = (
            "@font-face {\n"
            "  font-family: 'Inter';\n"
            "  src: url('fonts/inter.woff2') format('woff2');\n"
            "}\n"
            "body { font-family: 'Inter', sans-serif; }\n"
        )
    (assets / "workbench.css").write_text(css_text, encoding="utf-8")

    if create_js:
        (assets / "workbench-engine.js").write_text(
            js_text if js_text is not None else DEFAULT_BOOTABLE_JS_STUB,
            encoding="utf-8",
        )

    if svg_sprite is None:
        svg_sprite = (
            '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n'
            '  <symbol id="wb-ico-home" viewBox="0 0 24 24"><path d="M3 12l9-9 9 9"/></symbol>\n'
            '  <symbol id="brand-acme" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></symbol>\n'
            "</svg>"
        )

    snap_block = ""
    if include_snapshot_tag:
        payload = snapshot_json if snapshot_json is not None else json.dumps(_make_valid_snapshot())
        snap_block = f'<script id="wb-snapshot-data" type="application/json">\n{payload}\n</script>'

    engine_tag = '  <script src="assets/workbench-engine.js"></script>\n' if include_engine_script_tag else ""

    html = (
        "<!DOCTYPE html>\n"
        '<html lang="en" data-theme="light" data-rev="r2">\n'
        "<head>\n"
        '  <meta charset="utf-8">\n'
        "  <title>Strata Workbench</title>\n"
        '  <link rel="stylesheet" href="assets/workbench.css">\n'
        f"  {head_extra}\n"
        "</head>\n"
        "<body>\n"
        f"  {svg_sprite}\n"
        '  <div class="wb-shell">\n'
        f'    <svg width="16" height="16"><use href="{icon_href}"/></svg>\n'
        f"    {body_extra}\n"
        "  </div>\n"
        f"  {snap_block}\n"
        f"{engine_tag}"
        "</body>\n"
        "</html>\n"
    )
    html_path = root / "index.html"
    html_path.write_text(html, encoding="utf-8")
    return html_path


class VerifyWorkbenchTests(unittest.TestCase):
    def test_valid_multi_revision_snapshot_passes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp))
            findings = vw.verify_html_file(html_path)
            self.assertEqual(findings, [])

            out = io.StringIO()
            err = io.StringIO()
            with redirect_stdout(out), redirect_stderr(err):
                code = vw.main([str(html_path), "--json"])
            self.assertEqual(code, 0)
            payload = json.loads(out.getvalue())
            self.assertTrue(payload["ok"])
            self.assertEqual(payload["errorCount"], 0)

    def test_rejects_missing_snapshot_script(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp), include_snapshot_tag=False)
            findings = vw.verify_html_file(html_path)
            self.assertTrue(any(f.check == "snapshot-schema" for f in findings))

    def test_rejects_malformed_snapshot_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp), snapshot_json="{ not valid json")
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(f.check == "snapshot-schema" and "JSON parse error" in f.message for f in findings)
            )

    def test_rejects_invalid_active_rev_and_page_kind(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            snap["activeRev"] = "r99"
            snap["revisions"][0]["pages"][0]["kind"] = "process-round"
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings]
            self.assertTrue(any("activeRev 'r99'" in m for m in msgs))
            self.assertTrue(any("invalid kind 'process-round'" in m for m in msgs))

    def test_rejects_module_script(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(
                Path(tmp),
                body_extra='<script type="module" src="assets/workbench-engine.js"></script>',
            )
            findings = vw.verify_html_file(html_path)
            self.assertTrue(any(f.check == "no-module-scripts" for f in findings))

    def test_rejects_external_runtime_assets_in_html_and_css(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(
                Path(tmp),
                head_extra='<link rel="stylesheet" href="https://cdn.example.invalid/app.css">',
                body_extra=(
                    '<img src="https://cdn.example.invalid/logo.png" alt="ext">'
                    '<script src="http://cdn.example.invalid/lib.js"></script>'
                ),
                css_text='@import url("https://fonts.example.invalid/inter.css");\nbody { color: #111; }\n',
            )
            findings = vw.verify_html_file(html_path)
            ext_findings = [f for f in findings if f.check == "no-external-assets"]
            self.assertGreaterEqual(len(ext_findings), 4)

    def test_rejects_missing_local_assets_and_font_face(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp), create_font=False, create_js=False)
            findings = vw.verify_html_file(html_path)
            local_msgs = [f.message for f in findings if f.check == "local-assets"]
            self.assertTrue(any("workbench-engine.js" in m for m in local_msgs))
            self.assertTrue(any("inter.woff2" in m for m in local_msgs))

    def test_rejects_broken_svg_xml(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            broken_svg = (
                '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">'
                '<symbol id="wb-ico-home" viewBox="0 0 24 24"><path d="M0 0"></symbol>'
                "</svg>"
            )
            html_path = _write_fixture(Path(tmp), svg_sprite=broken_svg)
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(f.check == "svg-sprite" and "Invalid inline SVG XML" in f.message for f in findings)
            )

    def test_rejects_nested_svg_symbol(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            nested_svg = (
                '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">'
                '<symbol id="wb-ico-home" viewBox="0 0 24 24">'
                '  <symbol id="brand-acme" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></symbol>'
                "</symbol>"
                "</svg>"
            )
            html_path = _write_fixture(Path(tmp), svg_sprite=nested_svg)
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(f.check == "svg-sprite" and "Nested <symbol" in f.message for f in findings)
            )

    def test_rejects_invalid_symbol_viewbox(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bad_vb_svg = (
                '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">'
                '<symbol id="wb-ico-home" viewBox="0 0 24"><path d="M0 0"/></symbol>'
                '<symbol id="brand-acme" viewBox="0 0 0 24"><circle cx="12" cy="12" r="8"/></symbol>'
                "</svg>"
            )
            html_path = _write_fixture(Path(tmp), svg_sprite=bad_vb_svg)
            findings = vw.verify_html_file(html_path)
            vb_errors = [f for f in findings if f.check == "svg-sprite" and "viewBox" in f.message]
            self.assertEqual(len(vb_errors), 2)

    def test_rejects_xlink_href_without_xmlns_xlink(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(
                Path(tmp),
                body_extra='<svg width="16" height="16"><use xlink:href="#wb-ico-home"/></svg>',
            )
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(f.check == "svg-sprite" and "xmlns:xlink" in f.message for f in findings)
            )

    def test_rejects_unresolved_use_href_and_diagram_brand_icon(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            snap["revisions"][0]["pages"][1]["sections"][0]["diagram"]["nodes"][0]["brandIcon"] = "ghost"
            html_path = _write_fixture(
                Path(tmp),
                snapshot_json=json.dumps(snap),
                body_extra='<svg width="16" height="16"><use href="#wb-ico-missing"/></svg>',
            )
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "svg-sprite"]
            self.assertTrue(any("#wb-ico-missing" in m for m in msgs))
            self.assertTrue(any("#brand-ghost" in m for m in msgs))

    def test_rejects_duplicate_target_keys_in_raw_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            raw = json.dumps(snap)
            # Duplicate "t-task-1" key inside the first revision's targets object
            needle = '"t-task-1": {'
            idx = raw.index(needle)
            end = raw.index("}", idx) + 1
            entry = raw[idx:end]
            raw_with_dup = raw[:end] + ", " + entry + raw[end:]

            html_path = _write_fixture(Path(tmp), snapshot_json=raw_with_dup)
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(f.check == "targets-and-dag" and "Duplicate JSON object keys" in f.message for f in findings)
            )

    def test_rejects_cyclic_plan_dag_with_exact_cycle_nodes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            r2_plan_tasks = snap["revisions"][1]["pages"][2]["sections"][0]["graph"]["tasks"]
            r2_plan_tasks.append(
                {
                    "taskId": "task-3",
                    "targetId": "t-task-2",
                    "milestoneId": "m1",
                    "title": "Cycle Closer",
                    "status": "blocked",
                    "dependsOn": ["task-2"],
                }
            )
            r2_plan_tasks[0]["dependsOn"] = ["task-3"]  # task-1 -> task-3 -> task-2 -> task-1

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            cycle_msgs = [
                f.message for f in findings if f.check == "targets-and-dag" and "Cycle detected" in f.message
            ]
            self.assertEqual(len(cycle_msgs), 1)
            self.assertIn("task-1", cycle_msgs[0])
            self.assertIn("task-2", cycle_msgs[0])
            self.assertIn("task-3", cycle_msgs[0])

    def test_rejects_non_strict_verification_status(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            snap["revisions"][1]["pages"][3]["sections"][0]["ledger"]["rows"][1]["status"] = "skipped"
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(f.check == "status-enum" and "'skipped'" in f.message for f in findings)
            )

    def test_rejects_unresolved_disposition_without_reanchor_and_dropped_comment(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            # Drop reAnchorNeeded on missing target t-legacy-slot in r2 AND drop cmt-r1-01
            r2_disps = snap["revisions"][1]["feedbackDispositions"]
            r2_disps[1].pop("reAnchorNeeded", None)
            snap["revisions"][1]["feedbackDispositions"] = [r2_disps[1]]

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            fc_msgs = [f.message for f in findings if f.check == "feedback-continuity"]
            self.assertTrue(any("reAnchorNeeded=true" in m for m in fc_msgs))
            self.assertTrue(any("dropped prior comments" in m and "cmt-r1-01" in m for m in fc_msgs))

    def test_forbid_regex_flag_detects_leakage_in_html_and_assets(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(
                Path(tmp),
                css_text="/* secret-codename-leak */\nbody { color: #222; }\n",
            )
            pat = re.compile(r"\bsecret-codename-leak\b")
            findings = vw.verify_html_file(html_path, [pat])
            self.assertTrue(any(f.check == "forbid-regex" for f in findings))

            out = io.StringIO()
            err = io.StringIO()
            with redirect_stdout(out), redirect_stderr(err):
                code = vw.main([str(html_path), "--forbid-regex", r"\bsecret-codename-leak\b"])
            self.assertEqual(code, 1)
            self.assertIn("forbid-regex", err.getvalue())

    def test_cli_invalid_regex_returns_usage_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp))
            out = io.StringIO()
            err = io.StringIO()
            with redirect_stdout(out), redirect_stderr(err):
                code = vw.main([str(html_path), "--forbid-regex", "[unclosed"])
            self.assertEqual(code, 2)
            self.assertIn("invalid --forbid-regex", err.getvalue())

    # ── Codex Blocking #2: Verification counts, contradictions & commit staleness ──

    def test_rejects_contradictory_verification_counts_and_not_run_as_passed(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rows = snap["revisions"][1]["pages"][3]["sections"][0]["ledger"]["rows"]
            # 1) status == "passed" when failed > 0
            rows[0]["counts"] = {"executed": 12, "passed": 10, "failed": 2, "notRun": 0, "inconclusive": 0}
            # 2) status == "passed" when executed == 0 and notRun > 0 + NOT RUN evidence
            rows[1]["status"] = "passed"
            rows[1]["evidence"] = "NOT RUN — skipped on CI"
            rows[1]["counts"] = {"executed": 0, "passed": 0, "failed": 0, "notRun": 2, "inconclusive": 0}
            # 3) status == "not run" when executed > 0
            rows.append({
                "rowId": "chk-3",
                "targetId": "t-chk-1",
                "title": "Contradictory Not Run",
                "status": "not run",
                "commit": "abc1234",
                "counts": {"executed": 3, "passed": 3, "failed": 0, "notRun": 0, "inconclusive": 0},
            })
            # 4) status == "failed" when failed == 0
            rows.append({
                "rowId": "chk-4",
                "targetId": "t-chk-2",
                "title": "Contradictory Failed",
                "status": "failed",
                "commit": "abc1234",
                "counts": {"executed": 4, "passed": 4, "failed": 0, "notRun": 0, "inconclusive": 0},
            })

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            vc_msgs = [f.message for f in findings if f.check == "verification-consistency"]
            self.assertTrue(any("chk-1" in m and "failed=2" in m for m in vc_msgs))
            self.assertTrue(any("chk-2" in m and "NOT RUN" in m for m in vc_msgs))
            self.assertTrue(any("chk-2" in m and "notRun=2" in m for m in vc_msgs))
            self.assertTrue(any("chk-3" in m and "'not run'" in m and "executed=3" in m for m in vc_msgs))
            self.assertTrue(any("chk-4" in m and "'failed'" in m and "failed=0" in m for m in vc_msgs))

    def test_rejects_verification_totals_rollup_mismatch(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            snap["revisions"][1]["summary"]["verificationTotals"] = {
                "executed": 99,
                "passed": 99,
                "failed": 0,
                "notRun": 0,
                "inconclusive": 0,
            }
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            vc_msgs = [f.message for f in findings if f.check == "verification-consistency"]
            self.assertTrue(any("summary.verificationTotals disagrees" in m for m in vc_msgs))

    def test_rejects_verification_totals_when_zero_tier_rows_supply_counts(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            for row in snap["revisions"][1]["pages"][3]["sections"][0]["ledger"]["rows"]:
                row.pop("counts", None)
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            vc_msgs = [f.message for f in findings if f.check == "verification-consistency"]
            self.assertTrue(
                any("zero verification ledger tier rows supply structured 'counts'" in m for m in vc_msgs)
            )

    def test_rejects_commit_mismatch_on_ledger_and_review_verdict_unless_stale(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            # Mismatch on ledger subjectCommit and review verdict subjectCommit vs r2 commit 'abc1234'
            snap["revisions"][1]["pages"][3]["sections"][0]["ledger"]["subjectCommit"] = "old0000"
            snap["revisions"][1]["pages"][3]["sections"][0]["ledger"]["rows"][0]["commit"] = "old0000"
            snap["revisions"][1]["pages"][3]["sections"][1]["subjectCommit"] = "old0000"
            snap["revisions"][1]["pages"][3]["sections"][1]["verdicts"][0]["subjectCommit"] = "old0000"

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            cs_msgs = [f.message for f in findings if f.check == "commit-staleness"]
            self.assertTrue(any("ver-checks" in m for m in cs_msgs))
            self.assertTrue(any("v-1" in m for m in cs_msgs))

            # Explicitly marking stale-needs-rerun passes commit-staleness
            for row in snap["revisions"][1]["pages"][3]["sections"][0]["ledger"]["rows"]:
                row["status"] = "stale-needs-rerun"
            snap["revisions"][1]["pages"][3]["sections"][1]["verdicts"][0]["verdict"] = "stale-needs-rerun"
            html_path2 = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings2 = vw.verify_html_file(html_path2)
            self.assertEqual([f for f in findings2 if f.check == "commit-staleness"], [])

    # ── Codex Blocking #4: Immutable feedback reconciliation & page target registration ──

    def test_rejects_silent_comment_origin_artifact_quote_or_target_mutation(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            r2_c1 = snap["revisions"][1]["feedbackDispositions"][0]
            r2_c1["rev"] = "r2"  # mutated origin rev
            r2_c1["artifactId"] = "art-other-99"  # mutated artifactId
            r2_c1["quote"] = "Rewritten quote"  # mutated quote
            r2_c1["targetId"] = "t-gate-1"  # mutated targetId without reAnchorNeeded

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            fc_msgs = [f.message for f in findings if f.check == "feedback-continuity"]
            self.assertTrue(any("mutated immutable origin rev" in m for m in fc_msgs))
            self.assertTrue(any("mutated immutable artifactId" in m for m in fc_msgs))
            self.assertTrue(any("mutated immutable quote" in m for m in fc_msgs))
            self.assertTrue(any("mutated targetId" in m for m in fc_msgs))

    def test_rejects_carried_comment_mutating_intent_or_request_text(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            r2_c1 = snap["revisions"][1]["feedbackDispositions"][0]
            r2_c1["intent"] = "clarify"
            r2_c1["requestText"] = "Silently altered request text."
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            fc_msgs = [f.message for f in findings if f.check == "feedback-continuity"]
            self.assertTrue(any("mutated immutable intent" in m for m in fc_msgs))
            self.assertTrue(any("mutated immutable requestText" in m for m in fc_msgs))

    def test_allows_reanchored_target_when_reanchor_flag_and_original_quote_preserved(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            r2_c2 = snap["revisions"][1]["feedbackDispositions"][1]
            r2_c2["targetId"] = "t-arch-ingest"  # moved from t-legacy-slot -> t-arch-ingest
            r2_c2["reAnchorNeeded"] = True
            # quote remains identical ("Legacy Adapter")
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            self.assertEqual(findings, [])

    def test_rejects_unregistered_page_target(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            snap["revisions"][1]["targets"].pop("verification", None)
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(
                    f.check == "targets-and-dag"
                    and "page 'verification' is missing a registered target entry" in f.message
                    for f in findings
                )
            )

    # ── Codex Blocking #6 & Reviewer F7: Classic JS portability & strict sprite checks ──

    def test_rejects_missing_classic_engine_script(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp), include_engine_script_tag=False)
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(
                    f.check == "classic-script" and "at least one local classic" in f.message
                    for f in findings
                )
            )

    def test_rejects_esm_syntax_inside_classic_js_file(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(
                Path(tmp),
                js_text="import { x } from './other.js';\nexport const run = () => x;\n",
            )
            findings = vw.verify_html_file(html_path)
            cs_msgs = [f.message for f in findings if f.check == "classic-script"]
            self.assertTrue(any("ESM import/export syntax" in m for m in cs_msgs))
            if shutil.which("node"):
                self.assertTrue(any("--input-type=commonjs" in m for m in cs_msgs))

    def test_rejects_comment_only_and_noop_classic_js_engine_file(self) -> None:
        cases = [
            "// wb-snapshot-data WorkbenchEngine\n/* comment only */\n",
            "(() => {})();\n",
            "   \n\t  \n",
        ]
        for stub in cases:
            with tempfile.TemporaryDirectory() as tmp:
                html_path = _write_fixture(Path(tmp), js_text=stub)
                findings = vw.verify_html_file(html_path)
                cs_msgs = [f.message for f in findings if f.check == "classic-script"]
                self.assertTrue(
                    any("bootable Workbench engine" in m for m in cs_msgs),
                    f"Expected classic-script bootable engine failure for stub {stub!r}, got {findings}",
                )

    def test_rejects_bare_string_literal_classic_js_engine_stub(self) -> None:
        spoof_cases = [
            '"wb-snapshot-data"; "WorkbenchEngine";\n',
            "window.WorkbenchEngine = {};\n",
            'window.WorkbenchEngine = { mount: "not-a-function" }; document.getElementById("wb-snapshot-data");\n',
        ]
        for stub in spoof_cases:
            with tempfile.TemporaryDirectory() as tmp:
                html_path = _write_fixture(Path(tmp), js_text=stub)
                findings = vw.verify_html_file(html_path)
                cs_msgs = [f.message for f in findings if f.check == "classic-script"]
                self.assertTrue(
                    any("bootable Workbench engine" in m for m in cs_msgs),
                    f"Expected classic-script bootable engine failure for spoof {stub!r}, got {findings}",
                )

        # Also prove the pure-Python fallback (when node is absent) rejects bare string literals
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp), js_text='"wb-snapshot-data"; "WorkbenchEngine";\n')
            with patch.object(vw.shutil, "which", return_value=None):
                findings = vw.verify_html_file(html_path)
            cs_msgs = [f.message for f in findings if f.check == "classic-script"]
            self.assertTrue(
                any("bootable Workbench engine" in m for m in cs_msgs),
                f"Pure-Python fallback must reject bare string literals, got {findings}",
            )

    def test_rejects_non_24x24_viewbox_and_invalid_symbol_prefix(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bad_sprite = (
                '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n'
                '  <symbol id="wb-ico-home" viewBox="0 0 48 12"><path d="M0 0h24"/></symbol>\n'
                '  <symbol id="custom-acme" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></symbol>\n'
                '  <symbol id="brand-acme" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></symbol>\n'
                "</svg>"
            )
            html_path = _write_fixture(Path(tmp), svg_sprite=bad_sprite)
            findings = vw.verify_html_file(html_path)
            svg_msgs = [f.message for f in findings if f.check == "svg-sprite"]
            self.assertTrue(any("exact viewBox='0 0 24 24'" in m and "0 0 48 12" in m for m in svg_msgs))
            self.assertTrue(any("custom-acme" in m and "wb-ico-" in m for m in svg_msgs))


class WorkbenchEngineSmokeTests(unittest.TestCase):
    """Boot & behavioral contract tests against the compiled dist/workbench-engine.js bundle."""

    def test_real_engine_bundle_passes_verifier_and_has_clean_relative_comments(self) -> None:
        self.assertTrue(ENGINE_BUNDLE.is_file(), f"Missing built bundle: {ENGINE_BUNDLE}")
        bundle_text = ENGINE_BUNDLE.read_text(encoding="utf-8")

        # Reviewer F9: clean relative src/*.ts comments, zero worktree UUIDs
        self.assertIn("// src/main.ts", bundle_text)
        self.assertIn("// src/state.ts", bundle_text)
        self.assertNotIn("/worktrees/", bundle_text)

        # Classic JS parse check + full verify_workbench integration
        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(Path(tmp), js_text=bundle_text)
            findings = vw.verify_html_file(html_path)
            self.assertEqual(findings, [])

    def test_schema_md_embedded_json_example_passes_verifier(self) -> None:
        self.assertTrue(SCHEMA_MD.is_file(), f"Missing schema.md: {SCHEMA_MD}")
        self.assertTrue(UI_SPRITE.is_file(), f"Missing ui-icons-sprite.svg: {UI_SPRITE}")
        schema_text = SCHEMA_MD.read_text(encoding="utf-8")
        match = re.search(
            r'<script id="wb-snapshot-data" type="application/json">\s*([\s\S]*?)\s*</script>',
            schema_text,
        )
        self.assertIsNotNone(match, "schema.md must contain a #wb-snapshot-data JSON example")
        assert match is not None
        raw_json = match.group(1)
        bundle_text = ENGINE_BUNDLE.read_text(encoding="utf-8")
        sprite_text = UI_SPRITE.read_text(encoding="utf-8")

        with tempfile.TemporaryDirectory() as tmp:
            html_path = _write_fixture(
                Path(tmp),
                snapshot_json=raw_json,
                svg_sprite=sprite_text,
                js_text=bundle_text,
                icon_href="#wb-ico-overview",
            )
            findings = vw.verify_html_file(html_path)
            self.assertEqual(findings, [])

    def test_engine_behavioral_contracts_via_node_dom_probe(self) -> None:
        node_bin = shutil.which("node")
        if not node_bin:
            self.skipTest("node not found on PATH")

        probe_script = r"""
const fs = require("node:fs");
const vm = require("node:vm");

// Minimal deterministic DOM harness for headless engine contract verification
class FakeClassList {
  constructor(el) { this.el = el; this.set = new Set(); }
  _syncFromString(str) {
    this.set = new Set(String(str || "").split(/\s+/).filter(Boolean));
  }
  add(...names) { names.forEach((n) => n && this.set.add(n)); this.el._className = [...this.set].join(" "); }
  remove(...names) { names.forEach((n) => this.set.delete(n)); this.el._className = [...this.set].join(" "); }
  toggle(name, force) {
    const on = force === undefined ? !this.set.has(name) : Boolean(force);
    if (on) this.set.add(name); else this.set.delete(name);
    this.el._className = [...this.set].join(" ");
    return on;
  }
  contains(name) { return this.set.has(name); }
}

class FakeNode {
  constructor(tagName) {
    this.tagName = String(tagName).toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attrs = new Map();
    this.listeners = new Map();
    this.style = {};
    this._className = "";
    this.classList = new FakeClassList(this);
    this._textContent = "";
    this._innerHTML = "";
    this.value = "";
    this.hidden = false;
    this.title = "";
    this.tabIndex = -1;
    this.focused = false;
    this.selected = false;
    this.selectionStart = 0;
    this.selectionEnd = 0;
  }
  get className() { return this._className; }
  set className(v) { this._className = String(v || ""); this.classList._syncFromString(this._className); }
  get textContent() {
    if (this.children.length === 0) {
      return this._innerHTML ? this._innerHTML.replace(/<[^>]+>/g, "") : this._textContent;
    }
    return this.children.map((c) => c.textContent).join("");
  }
  set textContent(v) {
    this.children = [];
    this._innerHTML = "";
    this._textContent = String(v ?? "");
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) {
    this.children = [];
    this._textContent = "";
    this._innerHTML = String(v ?? "");
  }
  setAttribute(k, v) {
    const s = String(v);
    this.attrs.set(k, s);
    if (k === "class") this.className = s;
    if (k === "title") this.title = s;
  }
  getAttribute(k) {
    if (k === "class") return this._className;
    return this.attrs.has(k) ? this.attrs.get(k) : null;
  }
  appendChild(child) {
    if (!child) return child;
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  append(...nodes) { nodes.forEach((n) => this.appendChild(n)); }
  prepend(node) { node.parentNode = this; this.children.unshift(node); }
  remove() {
    if (!this.parentNode) return;
    const idx = this.parentNode.children.indexOf(this);
    if (idx >= 0) this.parentNode.children.splice(idx, 1);
    this.parentNode = null;
  }
  contains(target) {
    if (this === target) return true;
    return this.children.some((c) => c.contains(target));
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const list = this.listeners.get(type) || [];
    this.listeners.set(type, list.filter((f) => f !== fn));
  }
  dispatchEvent(ev) {
    const list = this.listeners.get(ev.type) || [];
    for (const fn of list) fn(ev);
  }
  click() {
    this.dispatchEvent({ type: "click", preventDefault() {}, stopPropagation() {}, target: this });
  }
  focus() { this.focused = true; document.activeElement = this; }
  select() { this.selected = true; this.selectionStart = 0; this.selectionEnd = this.value.length; }
  setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }
  scrollIntoView() {}
  closest() { return null; }
  _matches(sel) {
    if (sel.startsWith(".")) return this.classList.contains(sel.slice(1));
    if (sel.startsWith("[")) {
      const m = sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
      if (!m) return false;
      const val = this.getAttribute(m[1]);
      return m[2] === undefined ? val !== null : val === m[2];
    }
    return this.tagName === sel.toUpperCase();
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (c._matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

const storageMap = new Map();
const localStorage = {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
  clear: () => storageMap.clear(),
};

let clipboardBehavior = "reject";
let deferredClipboardResolvers = [];
let execCommandResult = false;
const navigatorObj = {
  clipboard: {
    writeText: () => {
      if (clipboardBehavior === "reject") return Promise.reject(new Error("NotAllowedError"));
      if (clipboardBehavior === "defer") {
        return new Promise((resolve) => {
          deferredClipboardResolvers.push(resolve);
        });
      }
      return Promise.resolve(undefined);
    },
  },
};

const documentElement = new FakeNode("html");
const body = new FakeNode("body");
const document = {
  documentElement,
  body,
  readyState: "complete",
  activeElement: null,
  createElement: (tag) => new FakeNode(tag),
  createElementNS: (_ns, tag) => new FakeNode(tag),
  createTextNode: (t) => { const n = new FakeNode("#text"); n.textContent = t; return n; },
  getElementById: () => null,
  querySelector: (sel) => body.querySelector(sel),
  querySelectorAll: (sel) => body.querySelectorAll(sel),
  contains: (node) => body.contains(node),
  execCommand: () => execCommandResult,
  addEventListener: () => {},
};

const windowObj = {
  document,
  localStorage,
  navigator: navigatorObj,
  location: { hash: "" },
  history: { replaceState: (_s, _t, url) => { windowObj.location.hash = url; } },
  innerWidth: 1280,
  addEventListener: () => {},
  removeEventListener: () => {},
  setTimeout: (fn) => { fn(); return 1; },
  clearTimeout: () => {},
  setInterval: () => 1,
  clearInterval: () => {},
  matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
};

const context = vm.createContext({
  window: windowObj,
  document,
  navigator: navigatorObj,
  localStorage,
  HTMLElement: FakeNode,
  CSS: { escape: (s) => s },
  URLSearchParams,
  requestAnimationFrame: (fn) => fn(),
  cancelAnimationFrame: () => {},
  performance: { now: () => 0 },
  Blob,
  URL,
  console,
});

const bundleCode = fs.readFileSync(process.argv[1], "utf8");
vm.runInContext(bundleCode, context);
const engine = windowObj.WorkbenchEngine;
if (!engine) throw new Error("window.WorkbenchEngine did not register");

function makeSnap(topicId, r2Commit = "rev2head") {
  const mkTargets = (revTag) => ({
    overview: { targetId: "overview", pageId: "overview", artifactId: "p-ov", kind: "page", label: "Overview" },
    design: { targetId: "design", pageId: "design", artifactId: "p-des", kind: "page", label: "Design" },
    plan: { targetId: "plan", pageId: "plan", artifactId: "p-plan", kind: "page", label: "Plan" },
    verification: { targetId: "verification", pageId: "verification", artifactId: "p-ver", kind: "page", label: "Verification" },
    "t-target": {
      targetId: "t-target",
      pageId: "overview",
      artifactId: "art-1",
      kind: "node",
      label: "Ingest Node",
      quote: `Quote from ${revTag}`,
    },
    "t-no-quote": revTag === "r1"
      ? {
          targetId: "t-no-quote",
          pageId: "overview",
          artifactId: "art-2",
          kind: "node",
          label: "Unquoted Node",
        }
      : {
          targetId: "t-no-quote",
          pageId: "overview",
          artifactId: "art-2",
          kind: "node",
          label: "Unquoted Node",
          quote: "Quote added only in r2",
        },
    "t-task-long": { targetId: "t-task-long", pageId: "plan", artifactId: "art-plan", kind: "task", label: "Long Task" },
    "t-chk-pass": { targetId: "t-chk-pass", pageId: "verification", artifactId: "art-ver", kind: "check", label: "Stale Check" },
    "t-chk-notrun": { targetId: "t-chk-notrun", pageId: "verification", artifactId: "art-ver", kind: "check", label: "Not Run Check" },
    "t-verdict": { targetId: "t-verdict", pageId: "verification", artifactId: "art-rev", kind: "verdict", label: "Review" },
  });

  const mkPages = (ledgerCommit, verdictCommit, taskTitle) => [
    {
      pageId: "overview",
      kind: "overview",
      title: "Overview",
      sections: [{ id: "s-ov", title: "Summary", kind: "overview-summary" }],
    },
    {
      pageId: "plan",
      kind: "plan",
      title: "Plan",
      sections: [{
        id: "s-plan",
        title: "Plan DAG",
        kind: "task-graph",
        graph: {
          graphId: "g-1",
          title: "Delivery",
          asOfCommit: "deadbee",
          milestones: [{ milestoneId: "m1", label: "M1", order: 1 }],
          tasks: [
            {
              taskId: "T1",
              targetId: "t-task-long",
              milestoneId: "m1",
              title: taskTitle,
              status: "done",
              dependsOn: [],
              receiptCommit: "deadbee",
              summary: "Implements `renderInlineCode` safely without <script>alert(1)</script>.",
            },
            {
              taskId: "T2",
              targetId: "t-task-long",
              milestoneId: "m1",
              title: "Follow-up Check",
              status: "queued",
              dependsOn: ["T1"],
            },
          ],
        },
      }],
    },
    {
      pageId: "design",
      kind: "design",
      title: "Design",
      sections: [{
        id: "s-fig",
        title: "Topology",
        kind: "figure",
        diagram: {
          id: "fig-1",
          title: "Flow",
          width: 500,
          height: 200,
          nodes: [
            { id: "n1", label: "Source", x: 20, y: 40, w: 140, h: 72, chips: ["ok"] },
            { id: "n2", label: "Sink", x: 280, y: 40, w: 140, h: 72, chips: ["ok"] },
          ],
          edges: [{ id: "e1", from: "n1", to: "n2", label: "payload" }],
        },
      }],
    },
    {
      pageId: "verification",
      kind: "verification",
      title: "Verification",
      sections: [
        {
          id: "s-ver",
          title: "Checks",
          kind: "ledger",
          ledger: {
            ledgerId: "l-ver",
            title: "Checks",
            variant: "verification",
            subjectCommit: ledgerCommit,
            summaryCards: [
              { label: "Tiers Passed", value: "7 / 8", tone: "ok" },
              { label: "Checks Executed", value: 576, tone: "ok" },
            ],
            rows: [
              { rowId: "c1", targetId: "t-chk-pass", title: "Unit", status: "passed", commit: ledgerCommit, evidence: "Checked `verify_workbench.py`" },
              { rowId: "c2", targetId: "t-chk-notrun", title: "GPU", status: "not run", commit: ledgerCommit },
            ],
          },
        },
        {
          id: "s-rev",
          title: "Verdicts",
          kind: "review-verdicts",
          subjectCommit: verdictCommit,
          verdicts: [{
            verdictId: "v1",
            targetId: "t-verdict",
            reviewer: "Codex",
            scope: "Engine",
            verdict: "ACCEPT",
            subjectCommit: verdictCommit,
            summary: "Looks good for `old` commit.",
          }],
        },
      ],
    },
  ];

  return {
    schemaVersion: "1.0",
    sessionId: "sess-1",
    topicId,
    projectTitle: "Probe",
    activeRev: "r1",
    revisions: [
      {
        revId: "r1",
        label: "r1",
        commit: "rev1head",
        generatedAt: "2026-12-01T00:00:00Z",
        summary: {
          pinnedGoal: "Verify `inline` rendering & <unsafe> escaping.",
          delta: [{ kind: "changed", title: "Delta", detail: "Updated `state.ts` safely." }],
        },
        pages: mkPages("rev1head", "rev1head", "Implement Multi-Line Readable DAG Node Titles"),
        targets: mkTargets("r1"),
        feedbackDispositions: [],
      },
      {
        revId: "r2",
        label: "r2",
        commit: r2Commit,
        generatedAt: "2026-12-02T00:00:00Z",
        summary: {
          pinnedGoal: "Verify staleness.",
          highlights: [
            { label: "AUTOMATED VERIFICATION", value: "576 passed", tone: "ok", pageId: "verification", note: "All tiers green" },
            { label: "Open Decisions", value: "1", tone: "wait", pageId: "design" },
          ],
          readiness: [
            { id: "ready-ver", label: "Automated Verification", readyCount: 8, totalCount: 8, status: "ok", pageId: "verification", summary: "576 passed" },
            { id: "ready-design", label: "Core Design", readyCount: 1, totalCount: 1, status: "ok", pageId: "design" },
          ],
        },
        pages: mkPages("old9999", "old9999", "Implement Multi-Line Readable DAG Node Titles"),
        targets: mkTargets("r2"),
        feedbackDispositions: [],
      },
    ],
  };
}

function assert(cond, msg) {
  if (!cond) throw new Error("ASSERTION FAILED: " + msg);
}

(async () => {
  const host = document.createElement("div");
  body.appendChild(host);

  // 1. Provenance honesty + inline code rendering + status tone + SVG 22px & 2-line DAG + topbar aria-labels
  const instA = engine.mount(makeSnap("topic-alpha"), host);
  const searchBtn = host.querySelector(".wb-search-trigger");
  const fbBtn0 = host.querySelector(".wb-feedback-trigger");
  assert(searchBtn && searchBtn.getAttribute("aria-label") === "Search targets and pages", "Search trigger must carry explicit aria-label");
  assert(fbBtn0 && fbBtn0.getAttribute("aria-label") === "Open feedback drawer", "Feedback trigger must carry explicit aria-label with 0 drafts");
  const topProv = host.querySelector(".wb-provenance");
  assert(topProv && topProv.getAttribute("data-provenance-verified") === "false", "Missing provenance must render verified=false");
  assert(topProv.classList.contains("is-unverified"), "Missing provenance must have is-unverified");
  assert(topProv.textContent.includes("provenance: unverified"), "Missing provenance must show 'provenance: unverified'");
  assert(topProv.title === "Unverified provenance (no launcher attestation)", "Missing provenance tooltip mismatch: " + topProv.title);

  // Inline code rendering & HTML escaping
  const deltaDetail = host.querySelector(".wb-delta-detail");
  assert(deltaDetail && deltaDetail.innerHTML.includes('<code class="wb-inline-code">state.ts</code>'), "Backticks must render as wb-inline-code");
  const goalText = host.querySelector(".wb-goal-text");
  assert(goalText && goalText.innerHTML.includes("&lt;unsafe&gt;") && !goalText.innerHTML.includes("<unsafe>"), "HTML must be escaped before inline code");

  // Plan page: task provenance unverified + SVG chip height 22 + 2-line DAG tspan
  instA.store.navigatePage("plan");
  const taskProvs = host.querySelectorAll(".wb-provenance");
  assert(taskProvs.length >= 2 && taskProvs.every((p) => p.getAttribute("data-provenance-verified") === "false"), "Task as-of/receipt provenance without attestation must be unverified");
  const chipRects = host.querySelectorAll(".wb-node-chip-bg");
  assert(chipRects.length >= 1 && chipRects.every((r) => Number(r.getAttribute("height")) >= 22), "SVG node chips must be >= 22px tall");
  const tspans = host.querySelectorAll("tspan");
  assert(tspans.length >= 2, "Long DAG task title must wrap onto 2 <tspan> lines");

  // Design figure wire label pill height >= 22
  instA.store.navigatePage("design");
  const wireRects = host.querySelectorAll(".wb-wire-label-bg");
  assert(wireRects.length >= 1 && wireRects.every((r) => Number(r.getAttribute("height")) >= 22), "SVG wire label pills must be >= 22px tall");

  // Verification page on r1: 'not run' must use wb-status-neutral
  instA.store.navigatePage("verification");
  const r1Badges = host.querySelectorAll(".wb-badge");
  const notRunBadge = r1Badges.find((b) => b.textContent === "not run");
  assert(notRunBadge && notRunBadge.classList.contains("wb-status-neutral"), "'not run' must map to wb-status-neutral");

  // 2. Stale commit downgrade on r2 (Codex Blocking #1 + Iteration 2 summary cards)
  instA.store.switchRevision("r2");
  const r2Badges = host.querySelectorAll(".wb-badge");
  const staleBadges = r2Badges.filter((b) => b.textContent === "stale-needs-rerun");
  assert(staleBadges.length >= 3, "Stale ledger header, rows, and verdict must downgrade to stale-needs-rerun");
  assert(staleBadges.every((b) => b.classList.contains("wb-status-stop")), "stale-needs-rerun must map to wb-status-stop");
  assert(!r2Badges.some((b) => b.textContent === "ACCEPT"), "Stale review verdict must not display ACCEPT badge");
  assert(!r2Badges.some((b) => b.textContent === "passed" && b.classList.contains("wb-status-ok")), "Stale check must not display passed ok badge");

  // Verification ledger summary cards must downgrade from wb-status-ok to wb-status-stop
  const ledgerSummaryPills = host.querySelectorAll(".wb-metric-pill");
  assert(ledgerSummaryPills.length === 2, "Expected 2 verification ledger summary cards");
  assert(ledgerSummaryPills.every((p) => p.classList.contains("wb-status-stop")), "Stale verification ledger summary cards must use wb-status-stop");
  assert(!ledgerSummaryPills.some((p) => p.classList.contains("wb-status-ok")), "Stale verification ledger must have zero green wb-status-ok summary cards");
  assert(ledgerSummaryPills.every((p) => p.textContent.includes("STALE (commit mismatch)")), "Stale ledger summary cards must include 'STALE (commit mismatch)'");
  assert(!ledgerSummaryPills.some((p) => p.textContent.includes("7 / 8")), "Stale ledger summary cards must not display '7 / 8'");

  // Overview metric cards & verification readiness items must downgrade to wb-status-stop when revision verification is stale
  instA.store.navigatePage("overview");
  const ovMetricCards = host.querySelectorAll(".wb-metric-card");
  const verMetricCard = ovMetricCards.find((c) => c.textContent.includes("AUTOMATED VERIFICATION"));
  assert(verMetricCard && verMetricCard.classList.contains("wb-status-stop") && !verMetricCard.classList.contains("wb-status-ok"), "Stale overview verification metric card must downgrade to wb-status-stop");
  assert(!verMetricCard.textContent.includes("576 passed"), "Stale overview verification metric card must not show '576 passed'");
  assert(verMetricCard.textContent.includes("Stale · commit mismatch — rerun required"), "Stale overview verification metric card must display stale rerun copy");
  assert(!ovMetricCards.some((c) => c.classList.contains("wb-status-ok")), "Stale overview must have zero green wb-status-ok verification metric cards");
  const readinessItems = host.querySelectorAll(".wb-readiness-item");
  const verReadiness = readinessItems.find((r) => r.textContent.includes("Automated Verification"));
  assert(verReadiness && verReadiness.classList.contains("wb-status-stop") && !verReadiness.classList.contains("wb-status-ok"), "Stale overview verification readiness tile must downgrade to wb-status-stop");
  assert(verReadiness.textContent.includes("Stale · commit mismatch — rerun required"), "Stale overview verification readiness tile must display stale rerun copy");
  const designReadiness = readinessItems.find((r) => r.textContent.includes("Core Design"));
  assert(designReadiness && designReadiness.classList.contains("wb-status-ok"), "Unrelated design readiness tile should remain ok");

  // 3. Topic-scoped drafts + open composer revision lock (Codex Blocking #3)
  instA.store.switchRevision("r1");
  instA.store.openFeedbackForTarget("t-target", "change");
  // Switch to r2 while feedback drawer is open!
  instA.store.switchRevision("r2");
  const formLocked = host.querySelector(".wb-feedback-form");
  assert(formLocked && formLocked.getAttribute("data-composer-rev") === "r1", "Open composer must stay locked to origin rev r1 after switching to r2");
  const lockNotice = host.querySelector(".wb-composer-rev-lock");
  assert(lockNotice && lockNotice.textContent.includes("locked to r1"), "Composer lock notice must be visible");
  const reanchorBtn = host.querySelector('[data-wb-action="reanchor-composer"]');
  assert(reanchorBtn && reanchorBtn.textContent.includes("Re-anchor to r2"), "Re-anchor to r2 button must exist");

  // Submitting while locked to r1 must save under r1, NOT r2
  const reqBox = formLocked.querySelector(".wb-textarea");
  reqBox.value = "Fix r1 ingest quote";
  formLocked.dispatchEvent({ type: "submit", preventDefault() {} });
  assert(instA.store.getState().drafts.length === 0, "Draft submitted while locked to r1 must NOT pollute r2 drafts");
  const r1Stored = JSON.parse(localStorage.getItem("gobbi-wb:sess-1:topic-alpha:r1") || "[]");
  assert(r1Stored.length === 1 && r1Stored[0].rev === "r1" && r1Stored[0].quote === "Quote from r1", "Draft must persist under topic-scoped r1 key with r1 quote");

  // Re-open on r1, switch to r2, click Re-anchor to r2 -> updates rev to r2 and refreshes quote to r2
  instA.store.switchRevision("r1");
  instA.store.openFeedbackForTarget("t-target", "change");
  instA.store.switchRevision("r2");
  host.querySelector('[data-wb-action="reanchor-composer"]').click();
  const formReanchored = host.querySelector(".wb-feedback-form");
  assert(formReanchored.getAttribute("data-composer-rev") === "r2", "Re-anchored composer must update to r2");
  const quoteField = formReanchored.querySelector(".wb-input");
  assert(quoteField.value === "Quote from r2", "Re-anchoring must refresh quote to r2 target quote");

  // Locked r1 composer whose r1 target has NO quote must stay empty when switching to r2 (never pull r2's quote)
  instA.store.setFeedbackOpen(false);
  instA.store.switchRevision("r1");
  instA.store.selectTarget("t-no-quote", false);
  instA.store.openFeedbackForTarget("t-no-quote", "change");
  instA.store.switchRevision("r2");
  const unquotedLockedForm = host.querySelector(".wb-feedback-form");
  assert(unquotedLockedForm && unquotedLockedForm.getAttribute("data-composer-rev") === "r1", "Unquoted composer must stay locked to r1");
  const unquotedField = unquotedLockedForm.querySelector(".wb-input");
  assert(unquotedField && unquotedField.value === "", "Locked r1 composer without r1 quote must stay empty on r2 (got: " + (unquotedField && unquotedField.value) + ")");
  unquotedLockedForm.querySelector(".wb-textarea").value = "Unquoted r1 draft";
  unquotedLockedForm.dispatchEvent({ type: "submit", preventDefault() {} });
  const r1StoredAfterUnquoted = JSON.parse(localStorage.getItem("gobbi-wb:sess-1:topic-alpha:r1") || "[]");
  const unquotedDraft = r1StoredAfterUnquoted.find((d) => d.requestText === "Unquoted r1 draft");
  assert(unquotedDraft && unquotedDraft.rev === "r1" && unquotedDraft.quote === undefined, "Unquoted r1 draft must NOT inherit r2 quote on persist");

  // Topic isolation: mount topic-beta under same sessionId & revId -> must NOT see topic-alpha draft
  localStorage.setItem("gobbi-wb:sess-1:topic-beta:r1", JSON.stringify([
    { commentId: "poison", sessionId: "sess-1", topicId: "topic-alpha", rev: "r1", targetId: "t-target", requestText: "wrong topic", state: "draft" }
  ]));
  const instB = engine.mount(makeSnap("topic-beta"), host);
  assert(instB.store.getState().drafts.length === 0, "Drafts from topic-alpha or mismatched topicId must never load into topic-beta");

  // 4. Clipboard failure must NOT mark copied or detach fallback textarea (Codex Blocking #7)
  instB.store.openFeedbackForTarget("t-target", "change");
  instB.store.addDraft({
    targetId: "t-target",
    artifactId: "art-1",
    targetLabel: "Ingest Node",
    pageId: "overview",
    quote: "Quote from r1",
    intent: "change",
    requestText: "Check clipboard fallback",
  });
  clipboardBehavior = "reject";
  execCommandResult = false;
  const textareaBefore = host.querySelector(".wb-export-textarea");
  const copyBtn = host.querySelector('[data-wb-action="copy-markdown"]');
  copyBtn.click();
  await new Promise((r) => setTimeout(r, 10));
  assert(instB.store.getState().drafts[0].state === "draft", "Failed clipboard copy must keep draft in 'draft' state");
  assert(host.querySelector(".wb-export-textarea") === textareaBefore, "Failed clipboard copy must NOT detach/re-render fallback textarea");
  assert(textareaBefore.focused && textareaBefore.selected, "Fallback textarea must stay focused and selected on clipboard failure");
  const statusEl = host.querySelector(".wb-export-status");
  assert(statusEl && statusEl.textContent === "Clipboard blocked — text selected below for manual copy", "Unexpected failure status message: " + (statusEl && statusEl.textContent));

  // Clipboard success DOES mark copied
  clipboardBehavior = "resolve";
  host.querySelector('[data-wb-action="copy-markdown"]').click();
  await new Promise((r) => setTimeout(r, 10));
  assert(instB.store.getState().drafts[0].state === "copied", "Successful clipboard copy must mark draft 'copied'");

  // Delayed async r1 clipboard resolution AFTER switching to r2 must mark ONLY r1 draft copied and leave r2 draft 'draft'
  windowObj.location.hash = "";
  const instAsync = engine.mount(makeSnap("topic-async-clip"), host);
  instAsync.store.addDraft({
    targetId: "t-target",
    artifactId: "art-1",
    targetLabel: "Ingest Node",
    pageId: "overview",
    quote: "Quote from r1",
    intent: "change",
    requestText: "Async r1 draft",
  });
  const fbBtn1 = host.querySelector(".wb-feedback-trigger");
  assert(fbBtn1 && fbBtn1.getAttribute("aria-label") === "Open feedback drawer (1 unsent draft)", "Feedback trigger aria-label must include unsent draft count (got: " + (fbBtn1 && fbBtn1.getAttribute("aria-label")) + ")");

  instAsync.store.switchRevision("r2");
  instAsync.store.addDraft({
    targetId: "t-target",
    artifactId: "art-1",
    targetLabel: "Ingest Node",
    pageId: "overview",
    quote: "Quote from r2",
    intent: "clarify",
    requestText: "Unsent r2 draft",
  });
  instAsync.store.switchRevision("r1");
  instAsync.store.setFeedbackOpen(true);

  clipboardBehavior = "defer";
  deferredClipboardResolvers = [];
  host.querySelector('[data-wb-action="copy-markdown"]').click();
  assert(deferredClipboardResolvers.length === 1, "Expected deferred clipboard promise to be queued");

  // Switch to r2 BEFORE the r1 clipboard promise resolves
  instAsync.store.switchRevision("r2");
  assert(instAsync.store.getState().drafts.length === 1 && instAsync.store.getState().drafts[0].state === "draft", "r2 draft must start as 'draft'");

  // Resolve r1 clipboard promise while viewing r2
  deferredClipboardResolvers.shift()();
  await new Promise((r) => setTimeout(r, 10));

  assert(instAsync.store.getState().drafts[0].state === "draft", "Delayed r1 clipboard resolution must leave active r2 draft as 'draft'");
  const asyncR2Stored = JSON.parse(localStorage.getItem("gobbi-wb:sess-1:topic-async-clip:r2") || "[]");
  const asyncR1Stored = JSON.parse(localStorage.getItem("gobbi-wb:sess-1:topic-async-clip:r1") || "[]");
  assert(asyncR2Stored.length === 1 && asyncR2Stored[0].state === "draft", "Delayed r1 clipboard resolution must NOT overwrite r2 localStorage state");
  assert(asyncR1Stored.length === 1 && asyncR1Stored[0].state === "copied", "Delayed r1 clipboard resolution must mark exported r1 draft as 'copied' in localStorage");

  // 5. Empty rev.commit auto-downgrades verification & review verdicts to stale-needs-rerun
  const instEmptyCommit = engine.mount(makeSnap("topic-empty-commit", ""), host);
  instEmptyCommit.store.navigatePage("verification");
  instEmptyCommit.store.switchRevision("r2");
  const emptyCommitStale = host.querySelectorAll(".wb-badge").filter((b) => b.textContent === "stale-needs-rerun");
  assert(emptyCommitStale.length >= 3 && emptyCommitStale.every((b) => b.classList.contains("wb-status-stop")), "Missing rev.commit must force stale-needs-rerun (wb-status-stop)");

  // 6. Single-row commit mismatch (ledger subjectCommit matches, one tier row differs) still downgrades Overview & Ledger summary cards
  windowObj.location.hash = "";
  const singleRowSnap = makeSnap("topic-single-row-stale", "rev2head");
  const r2VerSec = singleRowSnap.revisions[1].pages.find((p) => p.pageId === "verification").sections[0];
  const r2RevSec = singleRowSnap.revisions[1].pages.find((p) => p.pageId === "verification").sections[1];
  r2VerSec.ledger.subjectCommit = "rev2head";
  r2VerSec.ledger.rows[0].commit = "rev2head";
  r2VerSec.ledger.rows[1].commit = "stale111"; // single row mismatch
  r2RevSec.subjectCommit = "rev2head";
  r2RevSec.verdicts[0].subjectCommit = "rev2head";
  const instSingleRow = engine.mount(singleRowSnap, host);
  instSingleRow.store.switchRevision("r2");
  instSingleRow.store.navigatePage("verification");
  const srPills = host.querySelectorAll(".wb-metric-pill");
  assert(srPills.length === 2 && srPills.every((p) => p.classList.contains("wb-status-stop") && !p.classList.contains("wb-status-ok")), "Single stale tier row must downgrade verification ledger summary cards to wb-status-stop");
  instSingleRow.store.navigatePage("overview");
  const srOvCard = host.querySelectorAll(".wb-metric-card").find((c) => c.textContent.includes("AUTOMATED VERIFICATION"));
  assert(srOvCard && srOvCard.classList.contains("wb-status-stop") && !srOvCard.classList.contains("wb-status-ok"), "Single stale tier row must downgrade Overview verification metric card to wb-status-stop");

  console.log("ALL_ENGINE_CONTRACT_PROBES_PASSED");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
"""
        proc = subprocess.run(
            [node_bin, "-e", probe_script, str(ENGINE_BUNDLE)],
            text=True,
            capture_output=True,
            timeout=20,
            check=False,
        )
        self.assertEqual(
            proc.returncode,
            0,
            f"Node behavioral smoke probe failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}",
        )
        self.assertIn("ALL_ENGINE_CONTRACT_PROBES_PASSED", proc.stdout)


if __name__ == "__main__":
    unittest.main()
