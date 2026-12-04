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
WORKBENCH_CSS = REPO_ROOT / ".gobbi/projects/gobbi/skills/workbench/assets/workbench.css"
EXAMPLE_HTML = REPO_ROOT / ".gobbi/projects/gobbi/skills/workbench/examples/analytics-platform/index.html"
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
        "discussion": {
            "targetId": "discussion",
            "pageId": "discussion",
            "artifactId": "page-discussion",
            "kind": "page",
            "label": "Discussion",
        },
        "plan": {
            "targetId": "plan",
            "pageId": "plan",
            "artifactId": "page-plan",
            "kind": "page",
            "label": "Plan",
        },
        "results": {
            "targetId": "results",
            "pageId": "results",
            "artifactId": "page-results",
            "kind": "page",
            "label": "Results",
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
            "pageId": "results",
            "artifactId": "art-ver-01",
            "kind": "check",
            "label": "Unit Suite",
        },
        "t-chk-2": {
            "targetId": "t-chk-2",
            "pageId": "results",
            "artifactId": "art-ver-01",
            "kind": "check",
            "label": "GPU Bench",
        },
        "t-verdict-1": {
            "targetId": "t-verdict-1",
            "pageId": "results",
            "artifactId": "art-rev-01",
            "kind": "verdict",
            "label": "Independent Review",
        },
        "t-gate-1": {
            "targetId": "t-gate-1",
            "pageId": "discussion",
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
                "productArea": "Analytics Core",
                "sections": [
                    {
                        "id": "sec-fig",
                        "title": "System Topology",
                        "kind": "figure",
                        "decisionRefs": [
                            {
                                "code": "C2",
                                "label": "Snapshot Storage",
                                "status": "open",
                                "targetId": "t-gate-1",
                            }
                        ],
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
                ],
            },
            {
                "pageId": "discussion",
                "kind": "discussion",
                "pageCode": "C",
                "title": "Discussion",
                "sections": [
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
                            "affectedRefs": [
                                {
                                    "code": "S1",
                                    "label": "System Topology",
                                    "pageId": "design-core",
                                    "targetId": "t-arch-ingest",
                                }
                            ],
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
                "pageCode": "P",
                "title": "Plan",
                "sections": [
                    {
                        "id": "sec-dag",
                        "title": "Delivery DAG",
                        "kind": "task-graph",
                        "graph": {
                            "graphId": "dag-main",
                            "title": "Analytics Delivery Plan",
                            "milestones": [{"milestoneId": "m1", "label": "M1 Core", "order": 1}],
                            "tasks": [
                                {
                                    "taskId": "task-1",
                                    "targetId": "t-task-1",
                                    "milestoneId": "m1",
                                    "title": "Core Schema",
                                    "status": "done",
                                    "brandIcon": "acme",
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
                "pageId": "results",
                "kind": "results",
                "pageCode": "R",
                "title": "Results",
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
                                    "brandIcon": "acme",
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
        "sessionId": "sess-analytics-01",
        "topicId": "topic-core",
        "projectTitle": "Analytics Platform",
        "activeRev": "r2",
        "revisions": [
            {
                "revId": "r1",
                "label": "r1 · Initial Spec",
                "commit": "aaa1111",
                "generatedAt": "2026-12-01T10:00:00Z",
                "summary": {
                    "pinnedGoal": "Ship deterministic analytics pipeline.",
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
                    "pinnedGoal": "Ship deterministic analytics pipeline.",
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
        "  <title>Analytics Platform</title>\n"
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
            r2_plan_tasks = snap["revisions"][1]["pages"][3]["sections"][0]["graph"]["tasks"]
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
            snap["revisions"][1]["pages"][4]["sections"][0]["ledger"]["rows"][1]["status"] = "skipped"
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
            rows = snap["revisions"][1]["pages"][4]["sections"][0]["ledger"]["rows"]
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
            for row in snap["revisions"][1]["pages"][4]["sections"][0]["ledger"]["rows"]:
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
            snap["revisions"][1]["pages"][4]["sections"][0]["ledger"]["subjectCommit"] = "old0000"
            snap["revisions"][1]["pages"][4]["sections"][0]["ledger"]["rows"][0]["commit"] = "old0000"
            snap["revisions"][1]["pages"][4]["sections"][1]["subjectCommit"] = "old0000"
            snap["revisions"][1]["pages"][4]["sections"][1]["verdicts"][0]["subjectCommit"] = "old0000"

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            cs_msgs = [f.message for f in findings if f.check == "commit-staleness"]
            self.assertTrue(any("ver-checks" in m for m in cs_msgs))
            self.assertTrue(any("v-1" in m for m in cs_msgs))

            # Explicitly marking stale-needs-rerun passes commit-staleness
            for row in snap["revisions"][1]["pages"][4]["sections"][0]["ledger"]["rows"]:
                row["status"] = "stale-needs-rerun"
            snap["revisions"][1]["pages"][4]["sections"][1]["verdicts"][0]["verdict"] = "stale-needs-rerun"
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
            snap["revisions"][1]["targets"].pop("results", None)
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(
                    f.check == "targets-and-dag"
                    and "page 'results' is missing a registered target entry" in f.message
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

    # ── v2 Drafting Sheet primitives: Title Block, Summary Strip, Sheet Index, Diagram Ops Console ──

    def test_accepts_v2_drafting_sheet_fields_and_primitives(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            for rev in snap["revisions"]:
                ov_page = rev["pages"][0]
                ov_page["pageCode"] = "Index"
                ov_page["status"] = "Ready"
                ov_page["summaryStrip"] = [
                    {
                        "id": "cl-ver",
                        "label": "Verification",
                        "value": "12 passed",
                        "tone": "ok",
                        "pageId": "results",
                    },
                    {
                        "id": "cl-sev",
                        "label": "Severity",
                        "items": [
                            {"label": "High", "value": 2, "severityLevel": 3, "filterKey": "severity", "filterValue": "high"},
                            {"label": "Medium", "value": 5, "severityLevel": 2, "filterKey": "severity", "filterValue": "medium"},
                            {"label": "Low", "value": 3, "severityLevel": 1, "filterKey": "severity", "filterValue": "low"},
                        ],
                    },
                ]
                ov_page["sections"] = [
                    {
                        "id": "sec-idx",
                        "sheetNo": "01",
                        "title": "Sheet Index",
                        "caption": "Architectural index of all snapshot sheets by readiness.",
                        "kind": "sheet-index",
                        "index": {
                            "indexId": "idx-main",
                            "groups": [
                                {
                                    "label": "DESIGN",
                                    "entries": [
                                        {
                                            "pageId": "design-core",
                                            "pageCode": "D1",
                                            "title": "Platform",
                                            "readiness": "ready",
                                            "sections": [
                                                {
                                                    "sheetNo": "S1",
                                                    "title": "Architecture",
                                                    "sectionId": "sec-fig",
                                                    "issueChips": [{"id": "R10", "targetId": "t-arch-ingest", "severity": "high"}],
                                                },
                                            ],
                                        }
                                    ],
                                },
                                {
                                    "label": "DISCUSSION",
                                    "entries": [
                                        {
                                            "pageId": "discussion",
                                            "pageCode": "C",
                                            "title": "Discussion",
                                            "readiness": "draft",
                                            "sections": [
                                                {
                                                    "sheetNo": "C2",
                                                    "title": "Decision Gate",
                                                    "sectionId": "sec-gate",
                                                    "targetId": "t-gate-1",
                                                }
                                            ],
                                        }
                                    ],
                                },
                                {
                                    "label": "DELIVERY",
                                    "entries": [
                                        {"pageId": "plan", "pageCode": "P", "title": "Plan", "readiness": "draft"},
                                        {"pageId": "results", "pageCode": "R", "title": "Results", "readiness": "planned"},
                                    ],
                                },
                            ],
                        },
                    }
                ]

                design_page = rev["pages"][1]
                design_page["pageCode"] = "D1"
                design_page["status"] = "Ready"
                fig_sec = design_page["sections"][0]
                fig_sec["sheetNo"] = "S1"
                fig_sec["caption"] = "Layered architecture with step balloons, volume bars, and scenario playback."
                fig_sec["diagram"]["chartKind"] = "pipeline"
                fig_sec["diagram"]["nodes"][0]["barRatio"] = 0.75
                fig_sec["diagram"]["nodes"][0]["barLabel"] = "75%"
                fig_sec["diagram"]["nodes"][0]["stepBalloon"] = 1
                fig_sec["diagram"]["nodes"][0]["cutoverPin"] = "R10"
                fig_sec["diagram"]["nodes"][0]["issueChips"] = [{"id": "R10", "targetId": "t-arch-ingest"}]
                fig_sec["diagram"]["nodes"][0]["segments"] = [
                    {"label": "High", "value": 2, "shade": "ink"},
                    {"label": "Low", "value": 6, "shade": "light"},
                ]
                fig_sec["diagram"]["scenarios"] = [
                    {
                        "id": "sc-happy",
                        "label": "Nominal Flow",
                        "stepStrip": [
                            {"num": "1", "title": "Ingest", "guard": "valid?", "branchLabel": "1b Hold Due", "targetId": "t-arch-ingest"}
                        ],
                        "steps": [
                            {
                                "stepId": "st-1",
                                "title": "Ingest",
                                "caption": "Validated batch enters pipeline.",
                                "activeNodeIds": ["n-ingest"],
                                "activeEdgeIds": [],
                            }
                        ],
                    }
                ]
                fig_sec["diagram"]["legend"] = [{"label": "Data flow", "kind": "data"}]

                gate_sec = rev["pages"][2]["sections"][0]
                gate_sec["sheetNo"] = "C2"
                gate_sec["gate"]["options"][0]["previewSvg"] = (
                    '<svg viewBox="0 0 120 48"><rect x="4" y="4" width="112" height="40" fill="none" stroke="currentColor"/></svg>'
                )
                gate_sec["gate"]["options"][0]["optionSvg"] = (
                    '<svg viewBox="0 0 120 48"><use href="#wb-ico-home"/></svg>'
                )

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            self.assertEqual(findings, [])

    def test_rejects_invalid_v2_sheet_index_chart_kind_and_bar_ratio(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rev = snap["revisions"][1]
            rev["pages"][0]["sections"].append(
                {
                    "id": "sec-bad-idx",
                    "title": "Bad Index",
                    "kind": "sheet-index",
                    "index": {
                        "groups": [
                            {
                                "label": "DESIGN",
                                "entries": [
                                    {"pageId": "nonexistent-page", "pageCode": "D9", "title": "Ghost", "readiness": "shipped"}
                                ],
                            }
                        ]
                    },
                }
            )
            diag = rev["pages"][1]["sections"][0]["diagram"]
            diag["chartKind"] = "pie-3d"
            diag["nodes"][0]["barRatio"] = 1.8
            rev["pages"][2]["sections"][0]["gate"]["options"][0]["previewSvg"] = (
                '<svg viewBox="0 0 24 24"><use href="#wb-ico-undeclared"/></svg>'
            )

            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings]
            self.assertTrue(any("unknown pageId 'nonexistent-page'" in m for m in msgs))
            self.assertTrue(any("invalid readiness 'shipped'" in m for m in msgs))
            self.assertTrue(any("invalid chartKind 'pie-3d'" in m for m in msgs))
            self.assertTrue(any("barRatio must be a number in [0, 1]" in m for m in msgs))
            self.assertTrue(any("#wb-ico-undeclared" in m for m in msgs))

    # ── review-03 Verifier Hardening: Diagram steps, targetId refs, Sheet Index completeness, SVG CSS vars ──

    def test_rejects_broken_diagram_step_node_edge_and_packet_refs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            diag = snap["revisions"][1]["pages"][1]["sections"][0]["diagram"]
            diag["steps"] = [
                {
                    "stepId": "top-1",
                    "title": "Bad Top Step",
                    "caption": "References missing node and edge.",
                    "activeNodeIds": ["n-missing"],
                    "activeEdgeIds": ["e-missing"],
                    "packetEdgeId": "e-pkt-missing",
                }
            ]
            diag["scenarios"] = [
                {
                    "id": "sc-broken",
                    "label": "Broken Scenario",
                    "steps": [
                        {
                            "stepId": "sc-1",
                            "title": "Bad Scenario Step",
                            "caption": "References te-1.",
                            "activeNodeIds": ["n-ingest"],
                            "activeEdgeIds": ["te-1"],
                            "packetEdgeId": "te-1",
                        }
                    ],
                }
            ]
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "targets-and-dag"]
            self.assertTrue(any("unknown activeNodeId 'n-missing'" in m for m in msgs))
            self.assertTrue(any("unknown activeEdgeId 'e-missing'" in m for m in msgs))
            self.assertTrue(any("unknown packetEdgeId 'e-pkt-missing'" in m for m in msgs))
            self.assertTrue(any("unknown activeEdgeId 'te-1'" in m for m in msgs))
            self.assertTrue(any("unknown packetEdgeId 'te-1'" in m for m in msgs))

    def test_rejects_unregistered_section_sheet_index_decision_and_delta_target_ids(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rev = snap["revisions"][1]
            rev["pages"][1]["sections"][0]["targetId"] = "unregistered-sec-target"
            rev["pages"][2]["sections"][0]["gate"]["options"][0]["targetId"] = "unregistered-opt-target"
            rev["summary"]["delta"] = [
                {"title": "Delta", "detail": "Changed.", "targetId": "unregistered-delta-target"}
            ]
            rev["pages"][0]["sections"].append(
                {
                    "id": "sec-idx-bad-t",
                    "title": "Sheet Index",
                    "kind": "sheet-index",
                    "index": {
                        "groups": [
                            {
                                "label": "DESIGN",
                                "entries": [
                                    {
                                        "pageId": "design-core",
                                        "pageCode": "D1",
                                        "title": "Core",
                                        "sections": [
                                            {
                                                "sheetNo": "S1",
                                                "title": "Arch",
                                                "targetId": "unregistered-index-target",
                                            }
                                        ],
                                    }
                                ],
                            }
                        ]
                    },
                }
            )
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "targets-and-dag"]
            self.assertTrue(any("unregistered-sec-target" in m for m in msgs))
            self.assertTrue(any("unregistered-opt-target" in m for m in msgs))
            self.assertTrue(any("unregistered-delta-target" in m for m in msgs))
            self.assertTrue(any("unregistered-index-target" in m for m in msgs))

    def test_rejects_omitted_numbered_sheet_in_sheet_index(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rev = snap["revisions"][1]
            # Number Results page sections as R2 and R2b, but index only R2
            rev["pages"][4]["sections"][0]["sheetNo"] = "R2"
            rev["pages"][4]["sections"][1]["sheetNo"] = "R2b"
            rev["pages"][0]["sections"].append(
                {
                    "id": "sec-idx-omit",
                    "sheetNo": "01",
                    "title": "Sheet Index",
                    "kind": "sheet-index",
                    "index": {
                        "groups": [
                            {
                                "label": "DELIVERY",
                                "entries": [
                                    {
                                        "pageId": "results",
                                        "pageCode": "R",
                                        "title": "Results",
                                        "sections": [
                                            {"sheetNo": "R2", "title": "Check Matrix"}
                                        ],
                                    }
                                ],
                            }
                        ]
                    },
                }
            )
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "targets-and-dag"]
            self.assertTrue(any("omits numbered sheet(s): R2b" in m for m in msgs))

    def test_rejects_undefined_wb_css_custom_property_in_inline_svg(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rev = snap["revisions"][1]
            rev["pages"][2]["sections"][0]["gate"]["options"][0]["previewSvg"] = (
                '<svg viewBox="0 0 80 40">'
                '<rect fill="var(--wb-ink)" stroke="var(--wb-accent)" width="80" height="40"/>'
                "</svg>"
            )
            css = (
                "@font-face { font-family: 'Inter'; src: url('fonts/inter.woff2') format('woff2'); }\n"
                ":root { --wb-ink: #111111; --wb-paper: #fbfbf9; }\n"
            )
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap), css_text=css)
            findings = vw.verify_html_file(html_path)
            var_msgs = [f.message for f in findings if f.check == "svg-css-vars"]
            self.assertTrue(any("--wb-accent" in m for m in var_msgs))
            self.assertFalse(any("--wb-ink" in m for m in var_msgs))

            # Defining --wb-accent in linked CSS makes the check pass cleanly
            css_fixed = css + ":root { --wb-accent: #111111; }\n"
            html_path2 = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap), css_text=css_fixed)
            findings2 = vw.verify_html_file(html_path2)
            self.assertEqual([f for f in findings2 if f.check == "svg-css-vars"], [])

    # ── review-03 Round 2 (Codex B2, B3): strict step arrays, Sheet Index page completeness, diagram node/edge targets ──

    def test_rejects_null_or_non_string_step_arrays_and_packet_edge(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            diag = snap["revisions"][1]["pages"][1]["sections"][0]["diagram"]
            diag["steps"] = [
                {
                    "stepId": "null-edges",
                    "title": "Malformed Step",
                    "caption": "activeEdgeIds is null and activeNodeIds has non-string.",
                    "activeNodeIds": [123],
                    "activeEdgeIds": None,
                    "packetEdgeId": 99,
                },
                {
                    "stepId": "null-packet",
                    "title": "Explicit Null Packet Edge",
                    "caption": "packetEdgeId explicitly set to null.",
                    "activeNodeIds": ["n-ingest"],
                    "activeEdgeIds": [],
                    "packetEdgeId": None,
                },
            ]
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            schema_msgs = [f.message for f in findings if f.check == "snapshot-schema"]
            self.assertTrue(any("activeEdgeIds" in m and "must be an array" in m for m in schema_msgs))
            self.assertTrue(any("activeNodeIds[0]" in m and "non-empty string" in m for m in schema_msgs))
            self.assertTrue(any("null-edges" in m and "packetEdgeId" in m for m in schema_msgs))
            self.assertTrue(any("null-packet" in m and "packetEdgeId" in m and "None" in m for m in schema_msgs))

    def test_rejects_omitted_numbered_page_in_sheet_index(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rev = snap["revisions"][1]
            # Number sections on design-core AND results, but omit results entirely from Sheet Index
            rev["pages"][1]["sections"][0]["sheetNo"] = "S1"
            rev["pages"][4]["sections"][0]["sheetNo"] = "R1"
            rev["pages"][4]["sections"][1]["sheetNo"] = "R2"
            rev["pages"][0]["sections"].append(
                {
                    "id": "sec-idx-missing-page",
                    "sheetNo": "01",
                    "title": "Sheet Index",
                    "kind": "sheet-index",
                    "index": {
                        "groups": [
                            {
                                "label": "DESIGN",
                                "entries": [
                                    {
                                        "pageId": "design-core",
                                        "pageCode": "D1",
                                        "title": "Core",
                                        "sections": [
                                            {"sheetNo": "S1", "title": "Topology"},
                                        ],
                                    }
                                ],
                            }
                        ]
                    },
                }
            )
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "targets-and-dag"]
            self.assertTrue(any("omits page 'results'" in m and "R1, R2" in m for m in msgs))

    def test_rejects_unregistered_diagram_node_and_edge_target_id(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            diag = snap["revisions"][1]["pages"][1]["sections"][0]["diagram"]
            diag["nodes"][0]["targetId"] = "missing-node-target"
            diag["edges"] = [
                {
                    "id": "e-1",
                    "from": "n-ingest",
                    "to": "n-ingest",
                    "targetId": "missing-edge-target",
                }
            ]
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "targets-and-dag"]
            self.assertTrue(any("missing-node-target" in m for m in msgs))
            self.assertTrue(any("missing-edge-target" in m for m in msgs))

    def test_rejects_malformed_non_string_or_blank_target_ids_across_diagram_sites(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            diag = snap["revisions"][1]["pages"][1]["sections"][0]["diagram"]
            diag["targetId"] = 42
            diag["containers"] = [
                {"id": "c-1", "label": "Zone", "x": 0, "y": 0, "w": 300, "h": 200, "level": 1, "targetId": " "}
            ]
            diag["nodes"][0]["targetId"] = 42
            diag["nodes"][0]["issueChips"] = [{"id": "R10", "targetId": "   "}]
            diag["edges"] = [
                {"id": "e-1", "from": "n-ingest", "to": "n-ingest", "targetId": None}
            ]
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "targets-and-dag"]
            self.assertTrue(any("diagram 'fig-core' has malformed targetId 42" in m for m in msgs))
            self.assertTrue(any("container 'c-1' has malformed targetId ' '" in m for m in msgs))
            self.assertTrue(any("node 'n-ingest' has malformed targetId 42" in m for m in msgs))
            self.assertTrue(any("issueChip 'R10' has malformed targetId '   '" in m for m in msgs))
            self.assertTrue(any("edge 'e-1' has malformed targetId None" in m for m in msgs))

    # ── Workbench v3 Verifier Contracts: 5 Canonical Kinds, Design Purity, Discussion Decisions, Cross-Page Brand Icons ──

    def test_rejects_legacy_page_kinds_in_v3_verifier(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            snap["revisions"][1]["pages"][4]["kind"] = "verification"
            snap["revisions"][1]["pages"].append(
                {
                    "pageId": "legacy-issues",
                    "kind": "issues",
                    "title": "Legacy Issues",
                    "sections": [],
                }
            )
            snap["revisions"][1]["targets"]["legacy-issues"] = {
                "targetId": "legacy-issues",
                "pageId": "legacy-issues",
                "artifactId": "page-legacy-issues",
                "kind": "page",
                "label": "Legacy Issues",
            }
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "snapshot-schema"]
            self.assertTrue(any("invalid kind 'verification'" in m for m in msgs))
            self.assertTrue(any("invalid kind 'issues'" in m for m in msgs))

    def test_rejects_decision_gate_on_design_page(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            snap["revisions"][1]["pages"][1]["sections"].append(
                {
                    "id": "sec-illegal-gate",
                    "title": "Forbidden Inline Decision",
                    "kind": "decision-gate",
                    "gate": {
                        "gateId": "gate-illegal",
                        "targetId": "t-gate-1",
                        "title": "Forbidden Gate",
                        "prompt": "Should live on Discussion, never Design.",
                        "disposition": "open",
                        "options": [
                            {
                                "optionId": "opt-x",
                                "label": "Option X",
                                "pros": ["Fast"],
                                "cons": ["Wrong page"],
                            }
                        ],
                    },
                }
            )
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            purity_msgs = [f.message for f in findings if f.check == "design-purity"]
            self.assertEqual(len(purity_msgs), 1)
            self.assertIn("design-core", purity_msgs[0])
            self.assertIn("sec-illegal-gate", purity_msgs[0])

    def test_rejects_invalid_v3_decision_fields_and_non_discussion_decision_refs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rev = snap["revisions"][1]
            # 1) Design section decisionRefs pointing to a non-discussion target (plan task)
            rev["pages"][1]["sections"][0]["decisionRefs"].append(
                {
                    "code": "P1",
                    "label": "Not A Discussion",
                    "status": "open",
                    "targetId": "t-task-1",
                }
            )
            # 2) Decision gate invalid selectedOptionId, criteriaMatrix winnerOptionId, and affectedRefs targetId
            gate = rev["pages"][2]["sections"][0]["gate"]
            gate["disposition"] = "locked"
            gate["selectedOptionId"] = "opt-nonexistent"
            gate["criteriaMatrix"] = [
                {
                    "criterion": "Latency",
                    "values": {"opt-a": "1ms"},
                    "winnerOptionId": "opt-ghost",
                }
            ]
            gate["affectedRefs"].append(
                {"code": "S9", "label": "Missing Ref", "targetId": "unregistered-aff-target"}
            )
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "targets-and-dag"]
            self.assertTrue(any("expected a 'discussion' page" in m and "t-task-1" in m for m in msgs))
            self.assertTrue(any("selectedOptionId 'opt-nonexistent'" in m for m in msgs))
            self.assertTrue(any("winnerOptionId 'opt-ghost'" in m for m in msgs))
            self.assertTrue(any("unregistered-aff-target" in m for m in msgs))

    def test_accepts_sparse_single_page_zero_brand_cowork_snapshot(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            sparse_snap = {
                "schemaVersion": "3.0.0",
                "sessionId": "sess-sparse-01",
                "topicId": "topic-direct-fix",
                "projectTitle": "Direct Fix",
                "activeRev": "r1",
                "revisions": [
                    {
                        "revId": "r1",
                        "label": "Direct Cowork fix",
                        "commit": "abc1234",
                        "generatedAt": "2026-12-04T01:00:00Z",
                        "summary": {"pinnedGoal": "Fix retry backoff bug."},
                        "pages": [
                            {
                                "pageId": "topic-retry",
                                "kind": "topic",
                                "pageCode": "T1",
                                "status": "Ready",
                                "title": "Retry Backoff",
                                "planningMode": "skipped-cowork",
                                "sections": [
                                    {
                                        "id": "sec-plan-direct",
                                        "sheetNo": "01",
                                        "title": "Execution",
                                        "kind": "task-graph",
                                        "graph": {
                                            "graphId": "dag-direct",
                                            "title": "Execution",
                                            "planningMode": "skipped-cowork",
                                            "tasks": [
                                                {
                                                    "taskId": "T1",
                                                    "targetId": "t-direct-1",
                                                    "title": "Cap exponential backoff",
                                                    "status": "done",
                                                    "dependsOn": [],
                                                    "receiptCommit": "abc1234",
                                                    "agent": {
                                                        "type": "developer",
                                                        "model": "claude-sonnet-4-6",
                                                        "effort": "high",
                                                    },
                                                }
                                            ],
                                        },
                                    },
                                    {
                                        "id": "sec-review-hist",
                                        "sheetNo": "02",
                                        "title": "Review History",
                                        "kind": "ledger",
                                        "ledger": {
                                            "ledgerId": "l-reviews",
                                            "title": "Review History",
                                            "variant": "reviews",
                                            "rows": [
                                                {
                                                    "rowId": "rev-01",
                                                    "targetId": "t-rev-1",
                                                    "title": "Code Review",
                                                    "category": "Retry Guard",
                                                    "status": "ACCEPT",
                                                    "commit": "old0001",
                                                    "fields": {"iterations": "1"},
                                                    "agent": {
                                                        "type": "reviewer",
                                                        "model": "unverified",
                                                        "effort": "unverified",
                                                    },
                                                }
                                            ],
                                        },
                                    },
                                ],
                            }
                        ],
                        "targets": {
                            "topic-retry": {
                                "targetId": "topic-retry",
                                "pageId": "topic-retry",
                                "artifactId": "page:topic-retry",
                                "kind": "page",
                                "label": "Retry Backoff",
                            },
                            "t-direct-1": {
                                "targetId": "t-direct-1",
                                "pageId": "topic-retry",
                                "artifactId": "src/retry.ts",
                                "kind": "task",
                                "label": "Cap exponential backoff",
                            },
                            "t-rev-1": {
                                "targetId": "t-rev-1",
                                "pageId": "topic-retry",
                                "artifactId": "review-01",
                                "kind": "verdict",
                                "label": "Code Review",
                            },
                        },
                        "feedbackDispositions": [],
                    }
                ],
            }
            # Zero brand-* symbols in sprite -> sparse zero-brand 1-page snapshot MUST pass!
            ui_only_sprite = (
                '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n'
                '  <symbol id="wb-ico-home" viewBox="0 0 24 24"><path d="M3 12l9-9 9 9"/></symbol>\n'
                '  <symbol id="wb-rt-claude" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></symbol>\n'
                "</svg>"
            )
            html_path = _write_fixture(
                Path(tmp),
                snapshot_json=json.dumps(sparse_snap),
                svg_sprite=ui_only_sprite,
            )
            findings = vw.verify_html_file(html_path)
            self.assertEqual(findings, [])

    # ── review-04 Blocking Regression Tests (Codex B3, B4, B6) ──

    def test_rejects_locked_decision_missing_selected_option_rationale_or_source(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            gate = snap["revisions"][1]["pages"][2]["sections"][0]["gate"]
            gate["disposition"] = "locked"
            gate.pop("selectedOptionId", None)
            gate.pop("rationale", None)
            gate.pop("decisionSource", None)
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "snapshot-schema"]
            self.assertTrue(any("missing required non-empty 'selectedOptionId'" in m for m in msgs))
            self.assertTrue(any("missing required non-empty 'rationale'" in m for m in msgs))
            self.assertTrue(any("missing required non-empty 'decisionSource'" in m for m in msgs))

            # BOM-only U+FEFF strings must also be rejected identically to JS .trim()
            gate["selectedOptionId"] = "opt-a"
            gate["rationale"] = "\ufeff"
            gate["decisionSource"] = "\ufeff  "
            html_path_bom = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings_bom = vw.verify_html_file(html_path_bom)
            msgs_bom = [f.message for f in findings_bom if f.check == "snapshot-schema"]
            self.assertTrue(any("missing required non-empty 'rationale'" in m for m in msgs_bom))
            self.assertTrue(any("missing required non-empty 'decisionSource'" in m for m in msgs_bom))

    def test_rejects_criteria_matrix_row_missing_values_dict(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            gate = snap["revisions"][1]["pages"][2]["sections"][0]["gate"]
            gate["criteriaMatrix"] = [{"criterion": "Portability"}]
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            msgs = [f.message for f in findings if f.check == "snapshot-schema"]
            self.assertTrue(any("must include object field 'values'" in m for m in msgs))

    def test_rejects_decision_gate_on_plan_non_gate_decision_refs_and_null_target_record(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            rev = snap["revisions"][1]
            # 1) decision-gate placed on Plan page -> rejected by decision-ownership
            rev["pages"][3]["sections"].append(
                {
                    "id": "sec-plan-illegal-gate",
                    "title": "Illegal Plan Gate",
                    "kind": "decision-gate",
                    "gate": {
                        "gateId": "gate-plan-bad",
                        "targetId": "t-gate-1",
                        "title": "Plan Gate",
                        "prompt": "Must live on Discussion.",
                        "disposition": "open",
                        "options": [{"optionId": "o1", "label": "Opt 1", "pros": ["A"], "cons": ["B"]}],
                    },
                }
            )
            # 2) decisionRefs pointing to a non-gate target on Discussion (the page target 'discussion')
            rev["pages"][1]["sections"][0]["decisionRefs"].append(
                {
                    "code": "C1",
                    "label": "Decision Map",
                    "status": "open",
                    "targetId": "discussion",
                }
            )
            # 3) null target record referenced by decisionRefs -> clean Finding, NO AttributeError!
            rev["targets"]["t-null-gate"] = None
            rev["pages"][1]["sections"][0]["decisionRefs"].append(
                {
                    "code": "C9",
                    "label": "Null Target",
                    "status": "open",
                    "targetId": "t-null-gate",
                }
            )
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(
                    f.check == "decision-ownership" and "plan page 'plan'" in f.message
                    for f in findings
                )
            )
            self.assertTrue(
                any(
                    f.check == "targets-and-dag"
                    and "must reference a 'decision-gate' target" in f.message
                    and "discussion" in f.message
                    for f in findings
                )
            )
            self.assertTrue(
                any(
                    f.check == "snapshot-schema"
                    and "non-object target record" in f.message
                    and "t-null-gate" in f.message
                    for f in findings
                )
            )

    # ── review-04 Iteration 2 Parity Regression Tests (Codex B3, B5, Low B1) ──

    def test_rejects_whitespace_padded_option_id_and_selected_option_id(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            gate = snap["revisions"][1]["pages"][2]["sections"][0]["gate"]
            gate["disposition"] = "locked"
            gate["options"][0]["optionId"] = " opt-a "
            gate["selectedOptionId"] = "opt-a"
            gate["rationale"] = "Explicit rationale."
            gate["decisionSource"] = "discussion-01"
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            schema_msgs = [f.message for f in findings if f.check == "snapshot-schema"]
            self.assertTrue(
                any("optionId ' opt-a '" in m and "whitespace" in m for m in schema_msgs),
                f"Expected whitespace-padded optionId failure, got: {findings}",
            )
            # Also reject padded selectedOptionId directly
            gate["options"][0]["optionId"] = "opt-a"
            gate["selectedOptionId"] = " opt-a "
            html_path2 = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings2 = vw.verify_html_file(html_path2)
            schema_msgs2 = [f.message for f in findings2 if f.check == "snapshot-schema"]
            self.assertTrue(
                any("selectedOptionId" in m and "whitespace" in m for m in schema_msgs2),
                f"Expected whitespace-padded selectedOptionId failure, got: {findings2}",
            )

    def test_validates_agent_attribution_fields(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            snap = _make_valid_snapshot()
            # Invalid agent.type, blank model, and BOM-only effort on Plan task & Review verdict -> rejected!
            snap["revisions"][1]["pages"][3]["sections"][0]["graph"]["tasks"][0]["agent"] = {
                "type": "wizard",
                "model": "   ",
                "effort": "\ufeff",
            }
            snap["revisions"][1]["pages"][4]["sections"][1]["verdicts"][0]["agent"] = "not-an-object"
            html_path = _write_fixture(Path(tmp), snapshot_json=json.dumps(snap))
            findings = vw.verify_html_file(html_path)
            self.assertTrue(
                any(f.check == "status-enum" and "agent.type 'wizard'" in f.message for f in findings)
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "agent.model must be a non-empty string" in f.message for f in findings)
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "agent.effort must be a non-empty string" in f.message for f in findings)
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "field 'agent' must be an object" in f.message for f in findings)
            )

            # Codex F7: unhashable agent.type ([] / {}) and malformed optional fields must yield structured findings, never TypeError
            snap2 = _make_valid_snapshot()
            snap2["revisions"][1]["pages"][3]["sections"][0]["graph"]["tasks"][0]["agent"] = {
                "type": [],
                "model": "gpt-5.4",
                "effort": "high",
                "runtime": 42,
                "source": [],
                "verified": "true",
            }
            snap2["revisions"][1]["pages"][4]["sections"][1]["verdicts"][0]["agent"] = {
                "type": {},
                "model": "gpt-5.4",
                "effort": "high",
            }
            html_path2 = _write_fixture(Path(tmp) / "unhashable", snapshot_json=json.dumps(snap2))
            findings2 = vw.verify_html_file(html_path2)
            self.assertTrue(
                any(f.check == "status-enum" and "agent.type '[]'" in f.message for f in findings2),
                f"Expected structured status-enum finding for list agent.type, got: {findings2}",
            )
            self.assertTrue(
                any(f.check == "status-enum" and "agent.type '{}'" in f.message for f in findings2),
                f"Expected structured status-enum finding for dict agent.type, got: {findings2}",
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "agent.runtime must be a non-empty string" in f.message for f in findings2),
                f"Expected structured finding for non-string agent.runtime, got: {findings2}",
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "agent.source must be a non-empty string" in f.message for f in findings2),
                f"Expected structured finding for non-string agent.source, got: {findings2}",
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "agent.verified must be a boolean" in f.message for f in findings2),
                f"Expected structured finding for non-bool agent.verified, got: {findings2}",
            )

    def test_codebase_structure_validation_and_runtime_sprite_defs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            # 1) Valid codebase-structure + top-level <defs><linearGradient> + wb-rt-* symbols -> 0 findings
            snap = _make_valid_snapshot()
            rev2 = snap["revisions"][1]
            design_pid = rev2["pages"][1]["pageId"]
            rev2["targets"]["t-cb-mod"] = {
                "targetId": "t-cb-mod",
                "pageId": design_pid,
                "artifactId": "art-cb",
                "kind": "module",
                "label": "Core Engine",
            }
            rev2["targets"]["t-cb-sym"] = {
                "targetId": "t-cb-sym",
                "pageId": design_pid,
                "artifactId": "art-cb",
                "kind": "symbol",
                "label": "Router",
            }
            rev2["targets"]["t-cb-method"] = {
                "targetId": "t-cb-method",
                "pageId": design_pid,
                "artifactId": "art-cb",
                "kind": "method",
                "label": "dispatch()",
            }
            rev2["pages"][1]["sections"].append(
                {
                    "id": "s-cb-struct",
                    "title": "Codebase Structure",
                    "kind": "codebase-structure",
                    "codebaseStructure": {
                        "id": "cb-main",
                        "title": "Codebase Structure",
                        "modules": [
                            {
                                "id": "mod-core",
                                "name": "Core",
                                "path": "src/core/",
                                "layer": "Engine",
                                "targetId": "t-cb-mod",
                                "symbols": [
                                    {
                                        "id": "sym-router",
                                        "name": "Router",
                                        "kind": "class",
                                        "summary": "Routes commands deterministically.",
                                        "anchor": "src/core/router.ts:12",
                                        "targetId": "t-cb-sym",
                                        "methods": [
                                            {
                                                "name": "dispatch",
                                                "signature": "(cmd: Command) => Promise<void>",
                                                "visibility": "public",
                                                "targetId": "t-cb-method",
                                            },
                                            {
                                                "name": "normalizePath",
                                                "signature": "(raw: string) => string",
                                                "visibility": "protected",
                                            },
                                        ],
                                    }
                                ],
                            },
                            {
                                "id": "mod-api",
                                "name": "API",
                                "path": "src/api/",
                                "layer": "Surface",
                                "dependsOn": ["mod-core"],
                                "symbols": [
                                    {
                                        "id": "sym-handler",
                                        "name": "HttpHandler",
                                        "kind": "interface",
                                        "summary": "Public HTTP contract.",
                                        "anchor": "src/api/handler.ts:4",
                                        "methods": [
                                            {
                                                "name": "handle",
                                                "signature": "(req: Request) => Response",
                                            }
                                        ],
                                    }
                                ],
                            },
                        ],
                    },
                }
            )
            sprite_with_defs = (
                '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="display:none">'
                '<defs><linearGradient id="wb-grad-antigravity" x1="0%" y1="0%" x2="100%" y2="100%">'
                '<stop offset="0%" stop-color="#3186FF"/><stop offset="100%" stop-color="#00AC47"/>'
                "</linearGradient></defs>"
                '<symbol id="wb-ico-overview" viewBox="0 0 24 24"><rect width="20" height="20"/></symbol>'
                '<symbol id="wb-rt-claude" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></symbol>'
                '<symbol id="wb-rt-antigravity" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="url(#wb-grad-antigravity)"/></symbol>'
                '<symbol id="brand-acme" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></symbol>'
                "</svg>"
            )
            html_ok = _write_fixture(
                Path(tmp) / "cb-ok",
                snapshot_json=json.dumps(snap),
                svg_sprite=sprite_with_defs,
                icon_href="#wb-ico-overview",
            )
            self.assertEqual(vw.verify_html_file(html_ok), [])

            # 2) Negative cases: missing method signature, unknown dependsOn, bad symbol kind, unregistered targetId,
            #    plus Codex F3 optional field type errors (module.layer=9, symbol.implements={}, method.kind=123)
            bad_snap = json.loads(json.dumps(snap))
            bad_cb = bad_snap["revisions"][1]["pages"][1]["sections"][-1]["codebaseStructure"]
            bad_cb["modules"][1]["dependsOn"] = ["mod-nonexistent"]
            bad_cb["modules"][0]["layer"] = 9
            bad_cb["modules"][0]["symbols"][0]["kind"] = "wizard"
            bad_cb["modules"][0]["symbols"][0]["implements"] = {}
            bad_cb["modules"][0]["symbols"][0]["visibility"] = "secret"
            bad_cb["modules"][0]["symbols"][0]["targetId"] = "t-unregistered-sym"
            bad_cb["modules"][0]["symbols"][0]["methods"][0]["signature"] = "   "
            bad_cb["modules"][0]["symbols"][0]["methods"][0]["kind"] = 123
            html_bad = _write_fixture(
                Path(tmp) / "cb-bad",
                snapshot_json=json.dumps(bad_snap),
                svg_sprite=sprite_with_defs,
                icon_href="#wb-ico-overview",
            )
            findings = vw.verify_html_file(html_bad)
            self.assertTrue(
                any(f.check == "targets-and-dag" and "unknown module id 'mod-nonexistent'" in f.message for f in findings),
                f"Expected unknown dependsOn module finding, got: {findings}",
            )
            self.assertTrue(
                any(f.check == "status-enum" and "invalid kind 'wizard'" in f.message for f in findings),
                f"Expected invalid symbol kind finding, got: {findings}",
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "missing non-empty string 'signature'" in f.message for f in findings),
                f"Expected missing method signature finding, got: {findings}",
            )
            self.assertTrue(
                any(f.check == "targets-and-dag" and "unregistered targetId 't-unregistered-sym'" in f.message for f in findings),
                f"Expected unregistered symbol targetId finding, got: {findings}",
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "field 'layer' must be a non-empty string" in f.message for f in findings),
                f"Expected Codex F3 module.layer=9 finding, got: {findings}",
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "field 'implements' must be an array" in f.message for f in findings),
                f"Expected Codex F3 symbol.implements={{}} finding, got: {findings}",
            )
            self.assertTrue(
                any(f.check == "status-enum" and "invalid visibility 'secret'" in f.message for f in findings),
                f"Expected Codex F3 symbol.visibility finding, got: {findings}",
            )
            self.assertTrue(
                any(f.check == "snapshot-schema" and "field 'kind' must be a non-empty string" in f.message for f in findings),
                f"Expected Codex F3 method.kind=123 finding, got: {findings}",
            )

            # 3) Codex F7: broken local url(#wb-grad-antigravity) paint ref & missing required wb-rt-codex symbol
            broken_grad_sprite = sprite_with_defs.replace('id="wb-grad-antigravity"', 'id="wb-grad-renamed"')
            snap_codex = json.loads(json.dumps(snap))
            snap_codex["revisions"][1]["pages"][3]["sections"][0]["graph"]["tasks"][0]["agent"] = {
                "type": "developer",
                "runtime": "codex",
                "model": "gpt-5.4",
                "effort": "high",
            }
            html_f7 = _write_fixture(
                Path(tmp) / "f7-broken",
                snapshot_json=json.dumps(snap_codex),
                svg_sprite=broken_grad_sprite,
                icon_href="#wb-ico-overview",
            )
            findings_f7 = vw.verify_html_file(html_f7)
            self.assertTrue(
                any(
                    f.check == "svg-sprite"
                    and "Unresolved SVG fill reference 'url(#wb-grad-antigravity)'" in f.message
                    for f in findings_f7
                ),
                f"Expected Codex F7 broken url(#wb-grad-antigravity) finding, got: {findings_f7}",
            )
            self.assertTrue(
                any(
                    f.check == "svg-sprite"
                    and "requires official runtime icon '#wb-rt-codex'" in f.message
                    for f in findings_f7
                ),
                f"Expected Codex F7 missing wb-rt-codex sprite finding, got: {findings_f7}",
            )

            # 4) Codex F7 Round 2: Inspector-only target provenance (gate-mismatch-policy -> wb-rt-grok) checked against sprite
            snap_grok_target = json.loads(json.dumps(snap))
            snap_grok_target["revisions"][1]["targets"]["gate-mismatch-policy"] = {
                "targetId": "gate-mismatch-policy",
                "pageId": design_pid,
                "artifactId": "art-gate",
                "kind": "decision-gate",
                "label": "Mismatch Policy",
                "provenance": {"runtime": "grok", "model": "grok-4", "verified": True},
            }
            html_f7_target = _write_fixture(
                Path(tmp) / "f7-target-grok",
                snapshot_json=json.dumps(snap_grok_target),
                svg_sprite=sprite_with_defs,
                icon_href="#wb-ico-overview",
            )
            findings_f7_target = vw.verify_html_file(html_f7_target)
            self.assertTrue(
                any(
                    f.check == "svg-sprite"
                    and "gate-mismatch-policy" in f.message
                    and "requires official runtime icon '#wb-rt-grok'" in f.message
                    for f in findings_f7_target
                ),
                f"Expected Codex F7 Inspector target provenance wb-rt-grok finding, got: {findings_f7_target}",
            )


class WorkbenchEngineSmokeTests(unittest.TestCase):
    """Boot & behavioral contract tests against the compiled dist/workbench-engine.js bundle."""

    def test_v5_assets_runtime_icons_and_zero_orange_css(self) -> None:
        self.assertTrue(UI_SPRITE.is_file(), f"Missing ui-icons-sprite.svg: {UI_SPRITE}")
        self.assertTrue(WORKBENCH_CSS.is_file(), f"Missing workbench.css: {WORKBENCH_CSS}")
        sprite_text = UI_SPRITE.read_text(encoding="utf-8")
        css_text = WORKBENCH_CSS.read_text(encoding="utf-8")

        # All 4 official runtime icons must be declared with exact 24x24 viewBox and pass verifier
        for rt_id in ("wb-rt-claude", "wb-rt-antigravity", "wb-rt-codex", "wb-rt-grok"):
            self.assertIn(f'id="{rt_id}"', sprite_text, f"Missing official runtime icon #{rt_id}")
        sprite_findings: list[vw.Finding] = []
        declared_syms, _ = vw._check_inline_svgs(sprite_text, str(UI_SPRITE), sprite_findings)
        self.assertEqual(sprite_findings, [], f"ui-icons-sprite.svg failed verifier: {sprite_findings}")
        for rt_id in ("wb-rt-claude", "wb-rt-antigravity", "wb-rt-codex", "wb-rt-grok"):
            self.assertIn(rt_id, declared_syms)

        # Zero hardcoded orange hex codes anywhere in workbench.css
        for forbidden_hex in ("#d97706", "#b45309", "#f59e0b", "#fbbf24"):
            self.assertNotIn(
                forbidden_hex,
                css_text.lower(),
                f"Forbidden orange hex {forbidden_hex} found in workbench.css",
            )

    def test_real_engine_bundle_passes_verifier_and_has_clean_relative_comments(self) -> None:
        self.assertTrue(ENGINE_BUNDLE.is_file(), f"Missing built bundle: {ENGINE_BUNDLE}")
        bundle_text = ENGINE_BUNDLE.read_text(encoding="utf-8")

        # Reviewer F9: clean relative src/*.ts comments, zero worktree UUIDs, and zero forbidden substring matches
        self.assertIn("// src/main.ts", bundle_text)
        self.assertIn("// src/state.ts", bundle_text)
        self.assertNotIn("/worktrees/", bundle_text)
        self.assertNotIn("ri" + "ot", bundle_text.lower())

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
  scrollIntoView() { windowObj.__lastScrolledNode = this; }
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

const bundleCode = fs.readFileSync(process.argv[2], "utf8");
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
  assert(topProv.textContent.toLowerCase().includes("unverified") && topProv.querySelector(".wb-provenance-muted") !== null && topProv.querySelector(".wb-provenance-flag") === null, "Unverified provenance must render quiet .wb-provenance-muted text without alarming .wb-provenance-flag box");
  assert(topProv.title === "Unverified provenance (no launcher attestation)", "Missing provenance tooltip mismatch: " + topProv.title);

  // Inline code rendering & HTML escaping
  const deltaDetail = host.querySelector(".wb-delta-detail");
  assert(deltaDetail && deltaDetail.innerHTML.includes('<code class="wb-inline-code">state.ts</code>'), "Backticks must render as wb-inline-code");
  const goalText = host.querySelector(".wb-goal-text");
  assert(goalText && goalText.innerHTML.includes("&lt;unsafe&gt;") && !goalText.innerHTML.includes("<unsafe>"), "HTML must be escaped before inline code");

  // Plan page: pure topological 3-line task cards (0 milestone containers, 0 chip boxes, clean commit cells; full provenance in Inspector!)
  instA.store.navigatePage("plan");
  assert(host.querySelectorAll(".wb-container").length === 0, "Topological Plan DAG must render ZERO milestone wrapper containers");
  assert(host.querySelectorAll(".wb-node-chip-bg").length === 0, "Plan DAG task cards must render ZERO [Complete]/[coding] chip boxes");
  const planMatrixA = host.querySelector(".wb-delivery-matrix");
  assert(planMatrixA !== null && planMatrixA.querySelectorAll(".wb-provenance").length === 0, "Plan delivery matrix must NOT stamp provenance: unverified pills on every row");

  // Design figure: SVG node chips >= 22px tall & wire label pill height >= 22
  instA.store.navigatePage("design");
  const chipRects = host.querySelectorAll(".wb-node-chip-bg");
  assert(chipRects.length >= 1 && chipRects.every((r) => Number(r.getAttribute("height")) >= 22), "Design SVG node chips must be >= 22px tall");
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

  // 7. Drafting Sheet v2 primitives: Title Block, TOC, Sheet Index, Summary Strip cross-filter & stale downgrade,
  //    Ops Console step strip + .wb-tp + SVG barRatio/segments/stepBalloon/issueChips, Decision previewSvg/optionSvg,
  //    Plan inspector-only detail (zero .wb-task-spec-panel), Register 3-bar severity meters & pinpoint glyphs
  windowObj.location.hash = "";
  const v2Snap = {
    schemaVersion: "2.0",
    sessionId: "sess-v2",
    topicId: "topic-v2",
    projectTitle: "Analytics Platform",
    activeRev: "r1",
    revisions: [
      {
        revId: "r1",
        label: "r1",
        commit: "abc1234",
        generatedAt: "2026-12-03T12:00:00Z",
        summary: { pinnedGoal: "Deliver `Drafting Sheet` v2 cleanly." },
        targets: {
          overview: { targetId: "overview", pageId: "overview", artifactId: "p-ov", kind: "page", label: "Analytics Platform" },
          design: { targetId: "design", pageId: "design", artifactId: "p-des", kind: "page", label: "Platform" },
          plan: { targetId: "plan", pageId: "plan", artifactId: "p-plan", kind: "page", label: "Plan" },
          issues: { targetId: "issues", pageId: "issues", artifactId: "p-iss", kind: "page", label: "Issues" },
          verification: { targetId: "verification", pageId: "verification", artifactId: "p-ver", kind: "page", label: "Verification" },
          "t-node-1": { targetId: "t-node-1", pageId: "design", artifactId: "a-1", kind: "diagram-node", label: "Lakehouse" },
          "t-gate-v2": { targetId: "t-gate-v2", pageId: "design", artifactId: "a-2", kind: "decision-gate", label: "Catalog Boundary" },
          "t-plan-1": { targetId: "t-plan-1", pageId: "plan", artifactId: "a-3", kind: "task", label: "Build Engine" },
          "t-iss-h": { targetId: "t-iss-h", pageId: "issues", artifactId: "a-4", kind: "issue", label: "R10 High Gap" },
          "t-iss-m": { targetId: "t-iss-m", pageId: "issues", artifactId: "a-4", kind: "issue", label: "R11 Medium Gap" },
          "t-iss-l": { targetId: "t-iss-l", pageId: "issues", artifactId: "a-4", kind: "issue", label: "R12 Low Gap" },
          "t-ver-1": { targetId: "t-ver-1", pageId: "verification", artifactId: "a-5", kind: "check", label: "Unit Tier" },
        },
        pages: [
          {
            pageId: "overview",
            kind: "overview",
            title: "Analytics Platform",
            pageCode: "Index",
            status: "Ready",
            domains: ["coding", "design"],
            summaryStrip: [
              { id: "c-ver", label: "Verification", value: "576 passed", tone: "ok", pageId: "verification" },
              { id: "c-iss", label: "Open Issues", value: 3, tone: "wait", pageId: "issues" },
            ],
            sections: [
              {
                id: "s-idx",
                sheetNo: "01",
                title: "Sheet Index",
                caption: "Snapshot sheet map grouped by area.",
                kind: "sheet-index",
                index: {
                  groups: [
                    {
                      label: "DESIGN",
                      entries: [
                        {
                          pageId: "design",
                          pageCode: "D1",
                          title: "VizKit",
                          readiness: "ready",
                          summary: "3-tier specimens & runtime parity",
                          sections: [
                            { sheetNo: "S1", title: "Architecture", sectionId: "s-arch", issueChips: [{ id: "R10", targetId: "t-iss-h", severity: "high" }] },
                          ],
                        },
                      ],
                    },
                    {
                      label: "DELIVERY",
                      entries: [
                        { pageId: "plan", pageCode: "P", title: "Plan", readiness: "draft" },
                        {
                          pageId: "verification",
                          pageCode: "V",
                          title: "Verification",
                          readiness: "ready",
                          summary: "7/8 tiers passed (576 checks) · 2 accept",
                        },
                      ],
                    },
                    {
                      label: "ISSUES",
                      entries: [
                        { pageId: "issues", pageCode: "I", title: "Issues", readiness: "planned" },
                      ],
                    },
                  ],
                },
              },
            ],
          },
          {
            pageId: "design",
            kind: "design",
            title: "Platform",
            pageCode: "D1",
            status: "Ready",
            sections: [
              {
                id: "s-arch",
                sheetNo: "S1",
                title: "Architecture",
                caption: "Layered pipeline with scenario playback.",
                kind: "figure",
                diagram: {
                  id: "fig-v2",
                  title: "Recount Flow",
                  chartKind: "pipeline",
                  width: 640,
                  height: 220,
                  nodes: [
                    {
                      id: "n-a",
                      label: "Ingest",
                      x: 20,
                      y: 40,
                      w: 220,
                      h: 92,
                      targetId: "t-node-1",
                      barRatio: 0.8,
                      barLabel: "80%",
                      stepBalloon: 1,
                      cutoverPin: "R10",
                      issueChips: [{ id: "R10", targetId: "t-iss-h", severity: "high" }],
                    },
                    {
                      id: "n-b",
                      label: "Severity Layer",
                      x: 320,
                      y: 40,
                      w: 240,
                      h: 92,
                      segments: [
                        { label: "High", value: 2, shade: "ink" },
                        { label: "Medium", value: 4, shade: "mid" },
                      ],
                    },
                  ],
                  edges: [{ id: "e-ab", from: "n-a", to: "n-b", label: "sync" }],
                  scenarios: [
                    {
                      id: "sc-1",
                      label: "Nominal",
                      stepStrip: [
                        { num: "1", title: "Fetch", guard: "quota ok?", branchLabel: "1b Hold Unit as Due" },
                        { num: "2", title: "Commit" },
                      ],
                      steps: [
                        { stepId: "st-1", title: "Fetch", caption: "Reads source delta.", activeNodeIds: ["n-a"], activeEdgeIds: ["e-ab"] },
                        { stepId: "st-2", title: "Commit", caption: "Writes catalog snapshot.", activeNodeIds: ["n-b"], activeEdgeIds: [] },
                      ],
                    },
                    {
                      id: "sc-2",
                      label: "Retry Fault",
                      stepStrip: [{ num: "1", title: "Backoff" }],
                      steps: [{ stepId: "st-r1", title: "Backoff", caption: "Holds unit due.", activeNodeIds: ["n-a"], activeEdgeIds: [] }],
                    },
                  ],
                  legend: [{ label: "Data wire", kind: "data" }, { label: "Issue R10", kind: "issue" }],
                },
              },
              {
                id: "s-dec",
                sheetNo: "S2",
                title: "Catalog Boundary",
                kind: "decision-gate",
                gate: {
                  gateId: "g-v2",
                  targetId: "t-gate-v2",
                  title: "Catalog Boundary",
                  prompt: "Choose catalog isolation topology.",
                  disposition: "open",
                  options: [
                    {
                      optionId: "opt-1",
                      label: "Shared Store",
                      summary: "Single catalog root.",
                      previewSvg: '<svg class="wb-test-preview-svg" viewBox="0 0 80 40"><rect width="80" height="40"/></svg>',
                      pros: ["Simple"],
                      cons: ["Coupled"],
                      recommended: true,
                    },
                    {
                      optionId: "opt-2",
                      label: "Split Store",
                      summary: "Per-tenant catalog.",
                      optionSvg: '<svg class="wb-test-option-svg" viewBox="0 0 80 40"><circle cx="40" cy="20" r="16"/></svg>',
                      pros: ["Isolated"],
                      cons: ["More ops"],
                    },
                  ],
                },
              },
            ],
          },
          {
            pageId: "plan",
            kind: "plan",
            title: "Plan",
            pageCode: "P",
            status: "Draft",
            sections: [
              {
                id: "s-plan-v2",
                sheetNo: "P1",
                title: "Delivery Graph",
                kind: "task-graph",
                graph: {
                  graphId: "g-v2",
                  title: "Delivery Graph",
                  asOfCommit: "abc1234",
                  milestones: [{ milestoneId: "m1", label: "M1", order: 1 }],
                  tasks: [
                    {
                      taskId: "T1",
                      targetId: "t-plan-1",
                      milestoneId: "m1",
                      title: "Build Drafting Sheet Engine Primitives",
                      status: "done",
                      dependsOn: [],
                      receiptCommit: "abc1234",
                      summary: "Builds v2 primitives.",
                      specDetails: ["Ruled Title Block"],
                    },
                  ],
                },
              },
            ],
          },
          {
            pageId: "issues",
            kind: "issues",
            title: "Issues",
            pageCode: "I",
            status: "Draft",
            summaryStrip: [
              {
                id: "iss-sev",
                label: "By Severity",
                items: [
                  { label: "High", value: 1, severityLevel: 3, filterKey: "severity", filterValue: "high" },
                  { label: "Medium", value: 1, severityLevel: 2, filterKey: "severity", filterValue: "medium" },
                  { label: "Low", value: 1, severityLevel: 1, filterKey: "severity", filterValue: "low" },
                ],
              },
            ],
            sections: [
              {
                id: "s-iss-reg",
                sheetNo: "I2",
                title: "Issue Register",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-iss",
                  title: "Issues",
                  variant: "issues",
                  columns: [
                    { key: "rowId", label: "ID" },
                    { key: "title", label: "Issue" },
                    { key: "severity", label: "Severity" },
                    { key: "status", label: "Status" },
                  ],
                  rows: [
                    { rowId: "R10", targetId: "t-iss-h", title: "High Issue", severity: "high", status: "open" },
                    { rowId: "R11", targetId: "t-iss-m", title: "Medium Issue", severity: "medium", status: "deferred" },
                    { rowId: "R12", targetId: "t-iss-l", title: "Low Issue", severity: "low", status: "resolved" },
                  ],
                },
              },
            ],
          },
          {
            pageId: "verification",
            kind: "verification",
            title: "Verification",
            pageCode: "V",
            status: "Draft",
            summaryStrip: [
              {
                id: "vf-filter-unit",
                label: "Unit Tier",
                value: 1,
                filterKey: "category",
                filterValue: "unit",
              },
            ],
            sections: [
              {
                id: "s-ver-pipe",
                sheetNo: "V1",
                title: "Coverage Pipeline",
                caption: "7/8 tiers passed (576 checks) across active suites.",
                kind: "figure",
                diagram: {
                  id: "fig-ver-pipe",
                  title: "Coverage Pipeline",
                  chartKind: "pipeline",
                  width: 640,
                  height: 200,
                  nodes: [
                    { id: "vp-unit", label: "Unit Pass", sublabel: "476 passed ✓ · 0 not run", status: "passed", x: 20, y: 40, w: 180, h: 80, barRatio: 1.0, barLabel: "476" },
                    { id: "vp-live", label: "Live", sublabel: "◌ not run", status: "not run", x: 240, y: 40, w: 180, h: 80, barRatio: 0.0, barLabel: "0 / 1" },
                  ],
                  edges: [],
                },
              },
              {
                id: "s-ver-v2",
                sheetNo: "V2",
                title: "Test Tiers",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-ver-v2",
                  title: "Checks",
                  variant: "verification",
                  subjectCommit: "stale000", // intentional mismatch with rev commit abc1234!
                  rows: [
                    { rowId: "V1", targetId: "t-ver-1", title: "Unit Tier", category: "unit", status: "passed", commit: "stale000" },
                    { rowId: "V2", targetId: "t-ver-1", title: "Static Tier", category: "static", status: "inconclusive", commit: "stale000" },
                  ],
                },
              },
              {
                id: "s-ver-v2b",
                sheetNo: "V2b",
                title: "Source-to-Test Mirrors",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-ver-v2b",
                  title: "Source-to-Test Mirrors",
                  variant: "coverage",
                  rows: [
                    { rowId: "M1", targetId: "t-ver-1", title: "Mirror 1", category: "Match Telemetry", status: "passed" },
                    { rowId: "M2", targetId: "t-ver-1", title: "Mirror 2", category: "Match Telemetry", status: "passed" },
                    { rowId: "M3", targetId: "t-ver-1", title: "Mirror 3", category: "Platform", status: "passed" },
                    { rowId: "M4", targetId: "t-ver-1", title: "Mirror 4", category: "Platform", status: "passed" },
                    { rowId: "M5", targetId: "t-ver-1", title: "Mirror 5", category: "VizKit", status: "passed" },
                    { rowId: "M6", targetId: "t-ver-1", title: "Mirror 6", category: "VizKit", status: "passed" },
                    { rowId: "M7", targetId: "t-ver-1", title: "Mirror 7", category: "Core", status: "passed" },
                    { rowId: "M8", targetId: "t-ver-1", title: "Mirror 8", category: "Core", status: "passed" },
                  ],
                },
              },
            ],
          },
        ],
        feedbackDispositions: [],
      },
    ],
  };

  const instV2 = engine.mount(v2Snap, host);

  // Title Block (.wb-tb) cells + NO domain chip stack below H1
  const tb = host.querySelector(".wb-tb");
  assert(tb !== null, "Expected ruled architectural Title Block (.wb-tb)");
  assert(host.querySelector('[data-wb-tb-field="page"]').textContent.includes("Index"), "Title Block PAGE must render pageCode");
  assert(host.querySelector('[data-wb-tb-field="status"]').textContent.includes("Ready"), "Title Block STATUS must render page.status");
  assert(host.querySelector('[data-wb-tb-field="date"]').textContent.includes("2026-12-03"), "Title Block DATE must derive YYYY-MM-DD");
  assert(host.querySelector('[data-wb-tb-field="commit"]').textContent.includes("abc1234"), "Title Block COMMIT must render revision.commit");
  assert(host.querySelector('[data-wb-tb-field="rev"]').textContent.includes("r1"), "Title Block REV must render revision.revId");
  assert(host.querySelector(".wb-stage-domains") === null, "Domain chip stack below H1 must be eliminated");
  assert(host.querySelector(".wb-toc") !== null, "Compact horizontal CONTENTS (.wb-toc) must render");
  assert(host.querySelector(".wb-goal-row") !== null && host.querySelector(".wb-goal-text").innerHTML.includes("wb-inline-code"), "Overview must render 1-line GOAL row");

  // Summary Strip stale verification downgrade (since V2 ledger subjectCommit stale000 != abc1234)
  const v2Strip = host.querySelector(".wb-strip");
  assert(v2Strip !== null, "Summary Strip (.wb-strip) must render");
  const verCluster = v2Strip.querySelector('[data-cluster-id="c-ver"]');
  assert(verCluster && verCluster.classList.contains("wb-status-stop") && verCluster.textContent.includes("stale-needs-rerun"), "Stale verification Summary Strip cluster must downgrade to stale-needs-rerun (wb-status-stop)");
  assert(!verCluster.textContent.includes("576 passed"), "Stale verification Summary Strip cluster must NEVER show passing count");

  // Sheet Index (kind: "sheet-index") with boxed .wb-sno, completeness glyphs ●/◑/◌, clickable .wb-iss-chip,
  // AND Codex B1 stale downgrade on verification entry (never showing verbatim passing summary!)
  const idxGrid = host.querySelector(".wb-index-grid");
  assert(idxGrid !== null, "Sheet Index must render .wb-index-grid");
  const idxGlyphs = idxGrid.querySelectorAll(".wb-readiness-glyph").map((g) => g.textContent);
  assert(idxGlyphs.includes("●") && idxGlyphs.includes("◑") && idxGlyphs.includes("◌"), "Sheet Index must render monochrome completeness glyphs ●, ◑, ◌ on non-stale entries");
  // Codex B1 Round 2: Non-verification entry whose summary mentions '3-tier' MUST NOT be downgraded when verification is stale
  const designIdxEntry = idxGrid.querySelector('[data-index-page="design"]');
  assert(designIdxEntry && !designIdxEntry.classList.contains("wb-status-stop") && designIdxEntry.getAttribute("data-wb-stale") === null, "Non-verification Sheet Index entry ('3-tier specimens') must NOT be downgraded to stale");
  assert(designIdxEntry.textContent.includes("3-tier specimens"), "Non-verification Sheet Index summary must stay intact");
  const designIdxGlyph = designIdxEntry.querySelector(".wb-readiness-glyph");
  assert(designIdxGlyph && designIdxGlyph.textContent === "●" && designIdxGlyph.getAttribute("aria-label") === "Ready", "Non-verification Sheet Index readiness glyph must remain Ready");
  const verIdxEntry = idxGrid.querySelector('[data-index-page="verification"]');
  assert(verIdxEntry && verIdxEntry.classList.contains("wb-status-stop") && verIdxEntry.getAttribute("data-wb-stale") === "true", "Stale verification Sheet Index entry must downgrade to wb-status-stop with data-wb-stale=true");
  assert(!verIdxEntry.textContent.includes("7/8 tiers passed") && !verIdxEntry.textContent.includes("576 checks"), "Stale verification Sheet Index entry must NOT display verbatim passing summary");
  assert(verIdxEntry.textContent.includes("stale-needs-rerun"), "Stale verification Sheet Index entry must display stale-needs-rerun notice");
  const verIdxGlyph = verIdxEntry.querySelector(".wb-readiness-glyph");
  assert(verIdxGlyph && verIdxGlyph.textContent === "◇" && (verIdxGlyph.getAttribute("aria-label") || "").includes("stale-needs-rerun"), "Stale verification Sheet Index glyph must expose stale aria-label");
  const issChip = idxGrid.querySelector(".wb-iss-chip");
  assert(issChip && issChip.textContent === "R10", "Sheet Index must render clickable inline issue tab .wb-iss-chip");

  // Design page: Operations Console scenarios + stepStrip + .wb-tp + ul.wb-lgd + SVG barRatio/segments/stepBalloon/issueChips + Decision previewSvg & optionSvg
  instV2.store.navigatePage("design");
  assert(host.querySelectorAll(".wb-sheet").length === 3, "Design page must render opening Title Sheet + 2 numbered .wb-sheet wrappers");
  assert(host.querySelectorAll(".wb-scenario-tab").length === 2, "Diagram must render scenario tabs");
  assert(host.querySelectorAll(".wb-step-box").length === 2, "Diagram must render horizontal step strip boxes");
  assert(host.querySelector(".wb-step-guard") !== null && host.querySelector(".wb-step-branch") !== null, "Step strip must render guard diamond and dashed fault branch");
  const tpCount = host.querySelector(".wb-tp-count");
  assert(tpCount && tpCount.textContent === "– / 2", "Idle monochrome .wb-tp transport must display '– / N' (got: " + (tpCount && tpCount.textContent) + ")");
  host.querySelector(".wb-step-card").click();
  assert(tpCount.textContent === "1 / 2", "Clicking step strip card must step transport to '1 / 2'");
  assert(host.querySelector(".wb-lgd") !== null && host.querySelectorAll(".wb-lgd-item").length === 2, "Diagram must render inline trimmed legend ul.wb-lgd");
  assert(host.querySelector(".wb-svg-bar-fill") !== null, "Diagram node barRatio must render .wb-svg-bar-fill");
  assert(host.querySelectorAll(".wb-svg-seg").length === 2, "Diagram node segments must render stacked .wb-svg-seg rects");
  assert(host.querySelector(".wb-step-balloon") !== null, "Diagram node stepBalloon must render .wb-step-balloon");
  assert(host.querySelector(".wb-svg-iss-chip") !== null, "Diagram node issueChips must render .wb-svg-iss-chip");
  assert(host.querySelectorAll(".wb-decision-viewport").length === 2, "Decision options must render both previewSvg and optionSvg alias inside .wb-decision-viewport");

  // Plan page: redundant inline .wb-task-spec-panel removed; duplicate DAG heading suppressed (Reviewer F3); clicking row opens Inspector
  instV2.store.navigatePage("plan");
  assert(host.querySelector(".wb-task-spec-panel") === null, "Plan task-graph must NOT render redundant inline .wb-task-spec-panel");
  assert(host.querySelector(".wb-dag-stage").querySelector(".wb-figure-title") === null, "Embedded DAG toolbar inside renderTaskCoverageGraph must suppress duplicate .wb-figure-title");
  assert(host.querySelector(".wb-dag-stage").querySelector(".wb-card-title") === null, "When graph.title matches section title, renderTaskCoverageGraph must suppress duplicate h3");
  const matrixRow = host.querySelector(".wb-matrix-row");
  assert(matrixRow !== null, "Plan delivery matrix row must render");
  matrixRow.click();
  assert(instV2.store.getState().inspectorOpen === true, "Clicking Plan matrix row must open docked Inspector");
  assert(host.querySelector(".wb-inspector-task") !== null, "Inspector must render task receipt & spec details when task target selected");

  // Issues page: 3-bar monochrome severity meters + pinpoint glyphs + Codex L2 ('deferred' -> neutral) + Summary Strip click-to-filter Register
  instV2.store.navigatePage("issues");
  const deferredBadge = host.querySelectorAll(".wb-badge").find((b) => b.textContent === "deferred");
  assert(deferredBadge && deferredBadge.classList.contains("wb-status-neutral") && !deferredBadge.classList.contains("wb-status-wait"), "'deferred' must map to wb-status-neutral (schema.md §10)");
  const sevMeters = host.querySelectorAll(".wb-sev-bars");
  assert(sevMeters.some((m) => m.getAttribute("data-level") === "3") && sevMeters.some((m) => m.getAttribute("data-level") === "2") && sevMeters.some((m) => m.getAttribute("data-level") === "1"), "Register & Summary Strip must render 1/2/3-bar monochrome severity meters");
  assert(host.querySelectorAll(".wb-glyph").length >= 3, "Register must render pinpoint semantic glyphs (.wb-glyph) beside plain labels");
  assert(host.querySelectorAll(".wb-ledger-row").length === 3, "Issues Register must start with all 3 rows");
  const highFilterBtn = host.querySelector('[data-filter-key="severity"]');
  assert(highFilterBtn !== null, "Summary Strip must expose clickable filter button");
  highFilterBtn.click();
  assert(host.querySelectorAll(".wb-ledger-row").length === 1, "Clicking Summary Strip severity cluster must filter Register to 1 matching row");
  assert(highFilterBtn.classList.contains("is-active"), "Active Summary Strip filter button must reflect .is-active");
  highFilterBtn.click();
  assert(host.querySelectorAll(".wb-ledger-row").length === 3, "Clicking active Summary Strip filter again must clear filter");

  // Verification page: Codex B1 Coverage Pipeline stale downgrade + Codex B6 per-register filter isolation (V2 vs V2b) + Codex L2 ('inconclusive' -> neutral)
  instV2.store.navigatePage("verification");
  const pipeStage = host.querySelector(".wb-figure-stage");
  assert(pipeStage && pipeStage.getAttribute("data-wb-stale") === "true", "Stale Coverage Pipeline V1 stage must carry data-wb-stale=true");
  const pipeSvg = pipeStage.querySelector(".wb-diagram-svg");
  assert(pipeSvg && (pipeSvg.getAttribute("aria-label") || "").includes("stale-needs-rerun"), "Stale Coverage Pipeline SVG aria-label must reflect stale-needs-rerun");
  const pipeCap = host.querySelector('[data-wb-section="s-ver-pipe"]').querySelector(".wb-cap");
  assert(pipeCap && pipeCap.textContent.includes("stale-needs-rerun") && !pipeCap.textContent.includes("576 checks"), "Stale Coverage Pipeline caption must downgrade to stale-needs-rerun");
  const unitNode = pipeStage.querySelector('[data-node-id="vp-unit"]');
  assert(unitNode && unitNode.classList.contains("wb-status-stop") && unitNode.getAttribute("data-wb-stale") === "true", "Stale Coverage Pipeline tier node must downgrade to wb-status-stop");
  assert(!unitNode.textContent.includes("476 passed") && !/\bpass(?:ed)?\b|✓/i.test(unitNode.textContent) && unitNode.textContent.includes("stale — rerun required"), "Stale Coverage Pipeline tier node visible text must strip 'Pass'/'passed'/'✓' (got: " + unitNode.textContent + ")");
  const unitAria = unitNode.getAttribute("aria-label") || "";
  assert(!/\bpass(?:ed)?\b|✓/i.test(unitAria) && unitAria.includes("stale — rerun required"), "Stale Coverage Pipeline tier node aria-label must strip 'Pass'/'passed'/'✓' (got: " + unitAria + ")");
  assert(unitNode.querySelector(".wb-svg-bar-fill") === null, "Stale Coverage Pipeline tier node must reset passing barRatio to 0");
  const liveNode = pipeStage.querySelector('[data-node-id="vp-live"]');
  assert(liveNode && liveNode.textContent.includes("not run") && !liveNode.classList.contains("wb-status-stop"), "Honest 'not run' tier node must stay neutral");

  // Codex B6: clicking 'unit (1)' in V2 filters V2 -> 1 row while leaving V2b at all 8 rows
  const v2Ledger = host.querySelector('[data-ledger-id="l-ver-v2"]');
  const v2bLedger = host.querySelector('[data-ledger-id="l-ver-v2b"]');
  assert(v2Ledger && v2Ledger.querySelectorAll(".wb-ledger-row").length === 2, "V2 must start with 2 rows");
  assert(v2bLedger && v2bLedger.querySelectorAll(".wb-ledger-row").length === 8, "V2b must start with 8 rows");
  const unitChip = v2Ledger.querySelectorAll(".wb-chip").find((c) => c.textContent === "unit (1)");
  assert(unitChip !== null, "V2 must expose 'unit (1)' category facet chip");
  unitChip.click();
  assert(v2Ledger.querySelectorAll(".wb-ledger-row").length === 1, "Clicking 'unit (1)' in V2 must filter V2 to 1 row");
  assert(v2bLedger.querySelectorAll(".wb-ledger-row").length === 8, "Clicking 'unit (1)' in V2 must NEVER empty sibling V2b register (must stay at 8 rows)");
  // Reset V2 via its live re-rendered chip, then test Summary Strip filter routing -> V2 only (never V2b)
  v2Ledger.querySelectorAll(".wb-chip").find((c) => c.textContent === "unit (1)").click();
  assert(v2Ledger.querySelectorAll(".wb-ledger-row").length === 2, "Toggling active 'unit (1)' chip must restore V2 to 2 rows");
  const vfStripBtn = host.querySelector('[data-filter-key="category"]');
  assert(vfStripBtn !== null, "Verification Summary Strip filter button must exist");
  vfStripBtn.click();
  assert(v2Ledger.querySelectorAll(".wb-ledger-row").length === 1, "Summary Strip filter must route to V2 verification register");
  assert(v2bLedger.querySelectorAll(".wb-ledger-row").length === 8, "Summary Strip filter on Verification must leave V2b untouched at 8 rows");

  // Codex L2: 'inconclusive' status must map to wb-status-neutral (check via non-stale revision)
  windowObj.location.hash = "";
  const neutralToneSnap = makeSnap("topic-l2-tone", "rev1head");
  neutralToneSnap.revisions[0].pages.find((p) => p.pageId === "verification").sections[0].ledger.rows.push({
    rowId: "c-inc",
    targetId: "t-chk-pass",
    title: "Flaky Probe",
    status: "inconclusive",
    commit: "rev1head",
  });
  const instL2 = engine.mount(neutralToneSnap, host);
  instL2.store.navigatePage("verification");
  const incBadge = host.querySelectorAll(".wb-badge").find((b) => b.textContent === "inconclusive");
  assert(incBadge && incBadge.classList.contains("wb-status-neutral") && !incBadge.classList.contains("wb-status-wait"), "'inconclusive' must map to wb-status-neutral (schema.md §10)");

  // Codex B2 Round 2: Defensive playback guard against malformed null activeEdgeIds / activeNodeIds
  windowObj.location.hash = "";
  const malformedStepSnap = makeSnap("topic-b2-guard", "rev1head");
  malformedStepSnap.revisions[0].pages.find((p) => p.pageId === "design").sections[0].diagram.steps = [
    { stepId: "mal-1", title: "Malformed", caption: "Null arrays.", activeNodeIds: null, activeEdgeIds: null },
  ];
  const instB2 = engine.mount(malformedStepSnap, host);
  instB2.store.navigatePage("design");
  const nextBtnB2 = host.querySelectorAll(".wb-tp-btn").find((b) => b.textContent === "Next");
  assert(nextBtnB2 !== null, "Expected Next button on diagram transport");
  nextBtnB2.click(); // Must NOT throw TypeError!
  assert(host.querySelector(".wb-tp-count").textContent === "1 / 1", "Playback Next with null step arrays must degrade safely to 1 / 1");

  // 10) Workbench v3 Behavioral Contracts:
  //     - Unstroked SVG text root-cause fix (NO wb-el-* on <g>, ONLY on <rect>; NO inline paint-order on .wb-wire-label)
  //     - Full-perimeter SVG node status strokes (.wb-node-rect.wb-status-*, zero .wb-node-status-bar), .wb-svg-bar-fill.is-*, live pulse dots on active nodes, and .is-hover-connected / .is-live-flow edges
  //     - Plan semantics (queued -> neutral ○, in-progress -> wait ◐, partial badge ◐, segmented .wb-progress-seg-*)
  //     - Purified Design decisionRefs chip -> Discussion jump
  //     - Exemplary Discussion locked decision (.wb-decision-outcome-banner.is-locked, .is-chosen, .wb-decision-criteria-table, .wb-decision-meta-split, affectedRefs)
  //     - Results Stale Isolation (stale verification downgrades verification ledger/pipeline/verdicts/Summary Strip/Sheet Index while leaving sibling outputs ledger untouched!)
  //     - Canonical v3 Navigation Rail ordering (Overview -> Design -> Discussion -> Plan -> Results)
  windowObj.location.hash = "";
  const v3Snap = {
    schemaVersion: "3.0.0",
    sessionId: "sess-v3",
    topicId: "topic-v3",
    projectTitle: "Workbench v3 Probe",
    activeRev: "r1",
    revisions: [
      {
        revId: "r1",
        label: "v3 Snapshot",
        commit: "abc1234",
        generatedAt: "2026-12-03T14:00:00Z",
        provenance: { rev: "r1", commit: "abc1234", verified: true },
        summary: { pinnedGoal: "Verify every v3 behavioral invariant." },
        targets: {
          overview: { targetId: "overview", pageId: "overview", artifactId: "p-ov", kind: "page", label: "Overview" },
          "design-core": { targetId: "design-core", pageId: "design-core", artifactId: "p-d1", kind: "page", label: "Core" },
          discussion: { targetId: "discussion", pageId: "discussion", artifactId: "p-c", kind: "page", label: "Discussion" },
          plan: { targetId: "plan", pageId: "plan", artifactId: "p-p", kind: "page", label: "Plan" },
          results: { targetId: "results", pageId: "results", artifactId: "p-r", kind: "page", label: "Results" },
          "t-d-node": { targetId: "t-d-node", pageId: "design-core", artifactId: "a-d", kind: "node", label: "Retry Guard" },
          "t-gate-lock": { targetId: "t-gate-lock", pageId: "discussion", artifactId: "a-c", kind: "gate", label: "Lock Mode" },
          "t-p-1": { targetId: "t-p-1", pageId: "plan", artifactId: "a-p", kind: "task", label: "Done Task" },
          "t-p-2": { targetId: "t-p-2", pageId: "plan", artifactId: "a-p", kind: "task", label: "Active Task" },
          "t-p-3": { targetId: "t-p-3", pageId: "plan", artifactId: "a-p", kind: "task", label: "Queued Task" },
          "t-out-1": { targetId: "t-out-1", pageId: "results", artifactId: "a-out", kind: "output", label: "Shipped Bundle" },
          "t-chk-1": { targetId: "t-chk-1", pageId: "results", artifactId: "a-ver", kind: "check", label: "Unit Tier" },
          "t-vd-1": { targetId: "t-vd-1", pageId: "results", artifactId: "a-vd", kind: "verdict", label: "Reviewer" },
        },
        // Intentionally out-of-order pages to verify rail enforces Overview -> Design -> Discussion -> Plan -> Results
        pages: [
          {
            pageId: "results",
            kind: "results",
            pageCode: "R",
            status: "Current",
            title: "Results",
            summaryStrip: [
              { id: "rs-out", label: "Deliverables", value: "1 ready", tone: "ok", targetId: "t-out-1" },
              { id: "rs-ver", label: "Checks", value: "42 passed", tone: "ok", targetId: "t-chk-1" },
            ],
            sections: [
              {
                id: "s-res-outputs",
                sheetNo: "R1",
                title: "Deliverables",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-res-outputs",
                  title: "Deliverables",
                  variant: "outputs",
                  rows: [
                    {
                      rowId: "out-1",
                      targetId: "t-out-1",
                      title: "Engine Bundle",
                      category: "code",
                      status: "ready",
                      brandIcon: "acme",
                      commit: "abc1234",
                    },
                  ],
                },
              },
              {
                id: "s-res-pipe",
                sheetNo: "R2",
                title: "Coverage Pipeline",
                kind: "figure",
                diagram: {
                  id: "d-res-pipe",
                  title: "Coverage Pipeline",
                  chartKind: "pipeline",
                  width: 520,
                  height: 160,
                  nodes: [
                    { id: "rn-live", label: "Live", sublabel: "not run", status: "not run", x: 20, y: 30, w: 200, h: 80, barRatio: 0, barLabel: "0 / 1" },
                  ],
                  edges: [],
                },
              },
              {
                id: "s-res-ver",
                sheetNo: "R3",
                title: "Test Tiers",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-res-ver",
                  title: "Test Tiers",
                  variant: "verification",
                  subjectCommit: "stale999",
                  rows: [
                    {
                      rowId: "chk-1",
                      targetId: "t-chk-1",
                      title: "Unit Tier",
                      metric: "476 passed",
                      category: "unit",
                      status: "passed",
                      commit: "stale999",
                    },
                  ],
                },
              },
              {
                id: "s-res-cov",
                sheetNo: "R3b",
                title: "Source-to-Test Mirrors",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-res-cov",
                  title: "Source-to-Test Mirrors",
                  variant: "coverage",
                  rows: [
                    {
                      rowId: "cov-1",
                      targetId: "t-chk-1",
                      title: "Retry Guard Mirror",
                      category: "Core",
                      status: "passed",
                    },
                  ],
                },
              },
              {
                id: "s-res-verdicts",
                sheetNo: "R4",
                title: "Review Verdicts",
                kind: "review-verdicts",
                subjectCommit: "stale999",
                verdicts: [
                  {
                    verdictId: "vd-1",
                    targetId: "t-vd-1",
                    reviewer: "Coding Reviewer",
                    scope: "Bundle",
                    brandIcon: "acme",
                    verdict: "ACCEPT",
                    subjectCommit: "stale999",
                    summary: "PASS (ACCEPT): All checks verified on stale999.",
                  },
                  {
                    verdictId: "vd-2",
                    targetId: "t-vd-1",
                    reviewer: "Design Reviewer",
                    scope: "Prefix-Only Summary",
                    verdict: "ACCEPT",
                    subjectCommit: "stale999",
                    summary: "PASS (ACCEPT):",
                  },
                ],
              },
            ],
          },
          {
            pageId: "plan",
            kind: "plan",
            pageCode: "P",
            status: "Current",
            title: "Plan",
            sections: [
              {
                id: "s-plan-v3",
                sheetNo: "P1",
                title: "Delivery Graph",
                kind: "task-graph",
                graph: {
                  graphId: "g-v3",
                  title: "Delivery Graph",
                  milestones: [{ milestoneId: "m1", label: "M1" }],
                  tasks: [
                    { taskId: "T1", targetId: "t-p-1", milestoneId: "m1", title: "Done Task", status: "done", brandIcon: "acme", dependsOn: [] },
                    { taskId: "T2", targetId: "t-p-2", milestoneId: "m1", title: "Active Task", status: "in-progress", dependsOn: ["T1"] },
                    { taskId: "T3", targetId: "t-p-3", milestoneId: "m1", title: "Queued Task", status: "queued", dependsOn: ["T2"] },
                  ],
                },
              },
            ],
          },
          {
            pageId: "discussion",
            kind: "discussion",
            pageCode: "C",
            status: "Current",
            title: "Discussion",
            sections: [
              {
                id: "s-disc-map",
                sheetNo: "C1",
                title: "Decision Map",
                kind: "figure",
                diagram: {
                  id: "d-c1-map",
                  title: "Decision Map",
                  chartKind: "decision-map",
                  width: 520,
                  height: 140,
                  nodes: [
                    { id: "dm-c2", label: "C2 Lock Mode", x: 30, y: 30, w: 180, h: 64, level: 3, status: "locked", targetId: "t-gate-lock" },
                    { id: "dm-open", label: "C5 Open Choice", x: 260, y: 30, w: 180, h: 64, level: 3, status: "open" },
                  ],
                  edges: [
                    { id: "e-dm-open", from: "dm-c2", to: "dm-open", label: "informs", strokeClass: "wb-edge-meta", dashed: true },
                  ],
                },
              },
              {
                id: "s-disc-lock",
                sheetNo: "C2",
                title: "Lock Mode",
                kind: "decision-gate",
                targetId: "t-gate-lock",
                gate: {
                  gateId: "gate-lock",
                  targetId: "t-gate-lock",
                  title: "Lock Mode",
                  question: "How should concurrent retry requests be serialized?",
                  disposition: "locked",
                  selectedOptionId: "opt-strict",
                  rationale: "Strict atomic lock prevents duplicate charges deterministically.",
                  decisionSource: "discussion-01",
                  reversalEvidence: "Reopen if p99 wait exceeds 25ms.",
                  affectedRefs: [
                    { code: "S1", label: "Retry Flow", pageId: "design-core", targetId: "t-d-node" },
                  ],
                  criteriaMatrix: [
                    {
                      criterion: "Zero duplicates",
                      values: { "opt-strict": "Guaranteed", "opt-opt": "Async refund" },
                      winnerOptionId: "opt-strict",
                    },
                    {
                      criterion: "Incomplete row guard",
                      // Intentionally missing `values` to prove defensive renderer guard (Codex B4)
                    },
                  ],
                  options: [
                    {
                      optionId: "opt-strict",
                      label: "Strict Lock",
                      brandIcon: "acme",
                      pros: ["Deterministic"],
                      cons: ["409 retry"],
                      recommended: true,
                    },
                    {
                      optionId: "opt-opt",
                      label: "Optimistic",
                      pros: ["No lock"],
                      cons: ["Duplicate window"],
                    },
                  ],
                },
              },
              {
                id: "s-disc-incomplete",
                sheetNo: "C3",
                title: "Incomplete Locked Gate",
                kind: "decision-gate",
                gate: {
                  gateId: "gate-incomplete-test",
                  targetId: "discussion",
                  title: "Incomplete Locked Gate",
                  question: "Should never claim recommended option is locked.",
                  disposition: "locked",
                  recommendedOptionId: "opt-b",
                  options: [
                    { optionId: "opt-a", label: "Option A", pros: ["A"], cons: ["X"] },
                    { optionId: "opt-b", label: "Option B", pros: ["B"], cons: ["Y"], recommended: true },
                  ],
                },
              },
              {
                id: "s-disc-missing-rationale",
                sheetNo: "C4",
                title: "Locked Missing Rationale",
                kind: "decision-gate",
                gate: {
                  gateId: "gate-missing-rationale",
                  targetId: "discussion",
                  title: "Locked Missing Rationale",
                  question: "Selected option present, but numeric rationale & missing decisionSource.",
                  disposition: "accepted",
                  selectedOptionId: "opt-a",
                  rationale: 123,
                  options: [
                    { optionId: "opt-a", label: "Option A", pros: ["A"], cons: ["X"] },
                  ],
                },
              },
            ],
          },
          {
            pageId: "design-core",
            kind: "design",
            pageCode: "D1",
            status: "Current",
            title: "Core",
            sections: [
              {
                id: "s-des-arch",
                sheetNo: "S1",
                title: "Retry Flow",
                kind: "figure",
                decisionRefs: [
                  { code: "C2", label: "Lock Mode", status: "locked", targetId: "t-gate-lock" },
                ],
                diagram: {
                  id: "d-v3-arch",
                  title: "Retry Flow",
                  width: 640,
                  height: 220,
                  containers: [
                    { id: "c-zone", label: "Billing Zone", x: 10, y: 10, w: 600, h: 190, level: 2 },
                  ],
                  nodes: [
                    { id: "n-a", label: "Retry Guard", sublabel: "Atomic lock", x: 40, y: 60, w: 180, h: 72, level: 3, status: "done", barRatio: 1, barLabel: "100%", brandIcon: "acme", targetId: "t-d-node" },
                    { id: "n-b", label: "Store", sublabel: "Planned", x: 360, y: 60, w: 180, h: 72, level: 4, status: "queued" },
                  ],
                  edges: [
                    { id: "e-ab", from: "n-a", to: "n-b", label: "LockLease", strokeClass: "wb-edge-data" },
                  ],
                },
              },
            ],
          },
          {
            pageId: "overview",
            kind: "overview",
            pageCode: "Index",
            status: "Current",
            title: "Overview",
            sections: [
              {
                id: "s-ov-idx",
                sheetNo: "01",
                title: "Sheet Index",
                kind: "sheet-index",
                index: {
                  groups: [
                    {
                      label: "DESIGN",
                      entries: [{ pageId: "design-core", pageCode: "D1", title: "Core", readiness: "ready", brandIcons: ["acme"], sections: [{ sheetNo: "S1", title: "Retry Flow" }] }],
                    },
                    {
                      label: "DELIVERY",
                      entries: [{ pageId: "results", pageCode: "R", title: "Results", summary: "42 checks passed", readiness: "ready", sections: [{ sheetNo: "R1", title: "Deliverables" }, { sheetNo: "R2", title: "Test Tiers" }, { sheetNo: "R3", title: "Review Verdicts" }] }],
                    },
                  ],
                },
              },
            ],
          },
        ],
        feedbackDispositions: [],
      },
    ],
  };

  const instV3 = engine.mount(v3Snap, host);

  // Verify canonical v3 rail order: overview -> design-core -> discussion -> plan -> results
  const railPages = host.querySelectorAll(".wb-rail-item").map((b) => b.getAttribute("data-wb-page"));
  assert(
    JSON.stringify(railPages) === JSON.stringify(["overview", "design-core", "discussion", "plan", "results"]),
    "Navigation rail must order v3 pages canonically (got: " + JSON.stringify(railPages) + ")"
  );

  // Overview Sheet Index: decorative brandIcons suppressed on Sheet Index; results entry downgraded because verification is stale
  const ovResEntry = host.querySelector('[data-index-page="results"]');
  assert(ovResEntry && ovResEntry.getAttribute("data-wb-stale") === "true" && !ovResEntry.textContent.includes("42 checks passed"), "Stale verification must downgrade Results Sheet Index entry");
  const ovDesEntry = host.querySelector('[data-index-page="design-core"]');
  assert(ovDesEntry && ovDesEntry.querySelector(".wb-brand-icon-inline") === null, "Sheet Index must omit decorative brandIcons even when entry.brandIcons is supplied");

  // Design page: unstroked SVG <g> fix + full-stroke status on .wb-node-rect (ZERO .wb-node-status-bar) + hover connected-edge spotlight + decisionRefs chip -> Discussion jump
  instV3.store.navigatePage("design-core");
  assert(host.querySelectorAll(".wb-node-status-bar").length === 0, "Design SVG must emit ZERO .wb-node-status-bar left accent bars");
  const gContainer = host.querySelector(".wb-container");
  assert(gContainer && !gContainer.className.includes("wb-el-"), "<g class='wb-container'> must NEVER carry wb-el-* (prevents SVG text stroke inheritance)");
  const rContainer = host.querySelector(".wb-container-rect");
  assert(rContainer && rContainer.classList.contains("wb-el-2"), "Child <rect class='wb-container-rect'> must carry wb-el-2");
  const gNode = host.querySelector('[data-node-id="n-a"]');
  assert(gNode && !gNode.className.includes("wb-el-"), "<g class='wb-diagram-node'> must NEVER carry wb-el-*");
  const rNode = gNode.querySelector(".wb-node-rect");
  assert(rNode && rNode.classList.contains("wb-el-3") && rNode.classList.contains("wb-status-ok"), "Child <rect class='wb-node-rect'> with status='done' must carry wb-el-3 AND wb-status-ok for full-perimeter stroke");
  assert(gNode.querySelector(".wb-live-pulse-dot") === null && gNode.querySelector(".wb-live-pulse-ring") === null, "Settled 'done' node must NOT emit live pulse indicators");
  const barFillOk = gNode.querySelector(".wb-svg-bar-fill");
  assert(barFillOk && barFillOk.classList.contains("is-ok"), "SVG node barRatio fill must carry semantic tone class .is-ok");
  const gNodeQueued = host.querySelector('[data-node-id="n-b"]');
  const rNodeQueued = gNodeQueued.querySelector(".wb-node-rect");
  assert(rNodeQueued && rNodeQueued.classList.contains("wb-status-neutral"), "Child <rect class='wb-node-rect'> with status='queued' must carry wb-status-neutral");
  assert(gNodeQueued.querySelector(".wb-live-pulse-dot") === null, "Planned 'queued' node must NOT emit live pulse dot");
  // Connected-edge hover/focus spotlight on Design SVG
  const designEdge = host.querySelector('[data-edge-id="e-ab"]');
  assert(designEdge && !designEdge.classList.contains("is-hover-connected") && !designEdge.classList.contains("is-live-flow"), "Idle edge between settled nodes must have neither .is-hover-connected nor .is-live-flow");
  gNode.dispatchEvent({ type: "mouseenter" });
  assert(gNode.classList.contains("is-hover-source") && designEdge.classList.contains("is-hover-connected"), "Hovering node (mouseenter) must set .is-hover-source and .is-hover-connected on incident edges");
  gNode.dispatchEvent({ type: "mouseleave" });
  assert(!gNode.classList.contains("is-hover-source") && !designEdge.classList.contains("is-hover-connected"), "Leaving node (mouseleave) must clear .is-hover-source and .is-hover-connected");
  gNode.dispatchEvent({ type: "focusin" });
  assert(gNode.classList.contains("is-hover-source") && designEdge.classList.contains("is-hover-connected"), "Keyboard focusin on node must spotlight incident edges");
  gNode.dispatchEvent({ type: "focusout" });
  assert(!gNode.classList.contains("is-hover-source") && !designEdge.classList.contains("is-hover-connected"), "Keyboard focusout on node must clear edge spotlight");
  const wireLabel = host.querySelector(".wb-wire-label");
  assert(wireLabel && !wireLabel.getAttribute("style"), ".wb-wire-label must NOT set inline paint-order: stroke style");
  const decRefChip = host.querySelector('[data-wb-decision-ref="t-gate-lock"]');
  assert(decRefChip && decRefChip.classList.contains("is-locked") && decRefChip.textContent.includes("C2"), "Design sheet header must render clickable .wb-decision-ref-chip.is-locked");
  windowObj.__lastScrolledNode = null;
  decRefChip.click();
  assert(instV3.store.getState().activePageId === "discussion" && instV3.store.getState().selectedTargetId === "t-gate-lock", "Clicking Design decisionRefs chip must jump straight to Discussion decision target");
  // Codex B2: scrollIntoView target MUST be the C2 decision sheet (s-disc-lock), NEVER the C1 Decision Map SVG node dm-c2!
  assert(
    windowObj.__lastScrolledNode &&
      windowObj.__lastScrolledNode.tagName === "SECTION" &&
      windowObj.__lastScrolledNode.getAttribute("data-wb-section") === "s-disc-lock",
    "Clicking Design C2 chip must scroll to owning C2 decision sheet (s-disc-lock), NOT C1 Decision Map node (got: " +
      (windowObj.__lastScrolledNode && windowObj.__lastScrolledNode.tagName + " " + windowObj.__lastScrolledNode.getAttribute("data-wb-section") + " " + windowObj.__lastScrolledNode.getAttribute("data-node-id")) +
      ")"
  );

  // Discussion page: ZERO .wb-node-status-bar, full-stroke .wb-node-rect, live pulse dot ONLY on 'open' node, .is-live-flow on edge into 'open' node
  assert(host.querySelectorAll(".wb-node-status-bar").length === 0, "Discussion SVG must emit ZERO .wb-node-status-bar left accent bars");
  const dmLockedNode = host.querySelector('[data-node-id="dm-c2"]');
  const dmOpenNode = host.querySelector('[data-node-id="dm-open"]');
  assert(dmLockedNode && dmLockedNode.querySelector(".wb-node-rect").classList.contains("wb-status-ok") && dmLockedNode.querySelector(".wb-live-pulse-dot") === null, "Locked decision map node must carry full-stroke wb-status-ok and ZERO pulse dot");
  assert(dmOpenNode && dmOpenNode.querySelector(".wb-node-rect").classList.contains("wb-status-wait") && dmOpenNode.querySelector(".wb-live-pulse-dot") !== null && dmOpenNode.querySelector(".wb-live-pulse-ring") !== null, "Open decision map node must carry full-stroke wb-status-wait AND live pulse dot + ring");
  const dmEdge = host.querySelector('[data-edge-id="e-dm-open"]');
  assert(dmEdge && dmEdge.classList.contains("is-live-flow"), "Edge connecting an 'open' decision node must carry .is-live-flow");
  // Discussion page: locked decision outcome banner, chosen card, criteria table (incl. B4 guard), no duplicate Rationale (#5), incomplete locked banner (B3), affectedRefs chip
  const c2Sec = host.querySelector('[data-wb-section="s-disc-lock"]');
  const outcomeBanner = c2Sec && c2Sec.querySelector(".wb-decision-outcome-banner");
  assert(outcomeBanner && outcomeBanner.classList.contains("is-locked") && outcomeBanner.textContent.includes("Strict Lock"), "Locked decision must render .wb-decision-outcome-banner.is-locked with chosen option label");
  const chosenCard = c2Sec.querySelectorAll(".wb-option-card").find((c) => c.classList.contains("is-chosen"));
  assert(chosenCard !== undefined && chosenCard.querySelector(".wb-brand-icon-inline") !== null, "Chosen option card must carry .is-chosen and render opt.brandIcon");
  const criteriaTable = c2Sec.querySelector(".wb-decision-criteria-table");
  const winnerCell = criteriaTable && criteriaTable.querySelectorAll("td").find((td) => td.classList.contains("is-winner"));
  assert(winnerCell && winnerCell.textContent === "Guaranteed", "Criteria matrix winner cell must carry .is-winner without duplicating CSS ::before checkmark (got: " + (winnerCell && winnerCell.textContent) + ")");
  assert(c2Sec.querySelector(".wb-decision-details") !== null, "Settled locked decision must wrap compared options inside <details class='wb-decision-details'>");
  assert(c2Sec.querySelector(".wb-decision-details-summary").textContent === "View compared options", "Locked decision disclosure summary must say 'View compared options'");
  assert(c2Sec.querySelector(".wb-decision-disclaimer") === null, "Decision gate must NOT emit repeated per-card disclaimer");
  assert(c2Sec.querySelector(".wb-decision-question") === null, "Settled locked decision must NOT repeat questionText above outcome banner");
  assert(c2Sec.querySelectorAll(".wb-decision-meta-cell").length === 1 && c2Sec.querySelector(".wb-decision-meta-label").textContent === "Revisit if", "Locked decision with banner rationale must omit duplicate bottom Rationale cell and label 'Revisit if'");
  const c3Sec = host.querySelector('[data-wb-section="s-disc-incomplete"]');
  const incompleteBanner = c3Sec && c3Sec.querySelector(".wb-decision-outcome-banner");
  const incompleteHeading = incompleteBanner && incompleteBanner.querySelector(".wb-decision-outcome-title");
  assert(
    incompleteBanner &&
      incompleteBanner.classList.contains("is-incomplete") &&
      incompleteBanner.textContent.includes("gate-incomplete") &&
      incompleteHeading &&
      incompleteHeading.textContent.includes("Incomplete decision record") &&
      !incompleteHeading.textContent.includes("Locked") &&
      !incompleteBanner.textContent.includes("Option B"),
    "Locked decision missing selectedOptionId must render 'Incomplete decision record' without 'Locked' or 'Option B' (Codex Iter-3 B3; got: " +
      (incompleteHeading && incompleteHeading.textContent) +
      ")"
  );
  const c4Sec = host.querySelector('[data-wb-section="s-disc-missing-rationale"]');
  const c4Banner = c4Sec && c4Sec.querySelector(".wb-decision-outcome-banner");
  const c4Heading = c4Banner && c4Banner.querySelector(".wb-decision-outcome-title");
  assert(
    c4Banner &&
      c4Banner.classList.contains("is-incomplete") &&
      !c4Banner.classList.contains("is-locked") &&
      c4Banner.textContent.includes("gate-incomplete") &&
      c4Heading &&
      c4Heading.textContent.includes("Incomplete decision record") &&
      !c4Heading.textContent.includes("Locked") &&
      c4Banner.textContent.includes("rationale") &&
      c4Banner.textContent.includes("decisionSource"),
    "Locked/accepted gate with numeric rationale: 123 or missing decisionSource must render .is-incomplete safely without TypeError or 'Locked' heading (Codex Iter-3 B3)"
  );
  const affChip = host.querySelector('[data-wb-ref-target="t-d-node"]');
  assert(affChip !== null, "Decision gate must render clickable affectedRefs chip");

  // Plan page: ZERO .wb-node-status-bar, full-stroke .wb-node-rect, live pulse ONLY on in-progress T2 + .is-live-flow on incident edges, partial badge ◐, segmented progress bar
  instV3.store.navigatePage("plan");
  assert(host.querySelectorAll(".wb-node-status-bar").length === 0, "Plan DAG SVG must emit ZERO .wb-node-status-bar left accent bars");
  const planDagDoneNode = host.querySelector('[data-node-id="T1"]');
  const planDagActiveNode = host.querySelector('[data-node-id="T2"]');
  const planDagQueuedNode = host.querySelector('[data-node-id="T3"]');
  assert(planDagDoneNode && planDagDoneNode.querySelector(".wb-node-rect").classList.contains("wb-status-ok") && planDagDoneNode.querySelector(".wb-live-pulse-dot") === null, "Plan T1 (done) must carry full-stroke wb-status-ok and ZERO pulse dot");
  assert(planDagActiveNode && planDagActiveNode.querySelector(".wb-node-rect").classList.contains("wb-status-wait") && planDagActiveNode.querySelector(".wb-live-pulse-dot") !== null && planDagActiveNode.querySelector(".wb-live-pulse-ring") !== null, "Plan T2 (in-progress) must carry full-stroke wb-status-wait AND live pulse dot + ring");
  assert(planDagQueuedNode && planDagQueuedNode.querySelector(".wb-node-rect").classList.contains("wb-status-neutral") && planDagQueuedNode.querySelector(".wb-live-pulse-dot") === null, "Plan T3 (queued) must carry full-stroke wb-status-neutral and ZERO pulse dot");
  const dagEdgeT1T2 = host.querySelector('[data-edge-id="dag-T1-to-T2"]');
  const dagEdgeT2T3 = host.querySelector('[data-edge-id="dag-T2-to-T3"]');
  assert(dagEdgeT1T2 && dagEdgeT1T2.classList.contains("is-live-flow") && dagEdgeT2T3 && dagEdgeT2T3.classList.contains("is-live-flow"), "Edges incident to in-progress task T2 must carry .is-live-flow");
  assert(host.querySelector(".wb-progress-seg-ok") !== null && host.querySelector(".wb-progress-seg-wait") !== null, "Plan progress bar must render semantic .wb-progress-seg-ok and .wb-progress-seg-wait segments");
  assert(planDagQueuedNode && planDagQueuedNode.textContent.includes("○ Queued Task") && !planDagQueuedNode.textContent.includes("queued") && host.querySelectorAll(".wb-node-chip-bg").length === 0, "Plan DAG queued node must render minimal 3-line card with ○ glyph and ZERO chip boxes");
  const focusBarV3 = host.querySelector(".wb-plan-focus-bar");
  assert(focusBarV3 && focusBarV3.textContent.includes("1 / 3 done") && focusBarV3.textContent.includes("Active: T2"), "Plan focus bar must show done ratio and active task (got: " + (focusBarV3 && focusBarV3.textContent) + ")");
  const planRows = host.querySelectorAll(".wb-matrix-row");
  assert(planRows.length === 3, "Plan matrix must render all 3 tasks");
  assert(planRows[0].querySelector(".wb-brand-icon-inline") === null, "Plan delivery matrix must omit decorative per-task brand icons");
  const queuedStatus = planRows[2].querySelector(".wb-status-inline");
  assert(queuedStatus && queuedStatus.classList.contains("wb-status-neutral") && queuedStatus.textContent.includes("○") && queuedStatus.textContent.includes("Planned"), "Plan 'queued' task must map to wb-status-neutral with ○ Planned (got: " + (queuedStatus && queuedStatus.textContent) + ")");
  const activeStatus = planRows[1].querySelector(".wb-status-inline");
  assert(activeStatus && activeStatus.classList.contains("wb-status-wait") && activeStatus.textContent.includes("◐") && activeStatus.textContent.includes("In progress"), "Plan 'in-progress' task must map to wb-status-wait with ◐ In progress (got: " + (activeStatus && activeStatus.textContent) + ")");

  // Results page: ZERO .wb-node-status-bar, Stale Isolation (Codex B1) + L2 not-run track + B5 ReviewVerdict brandIcon
  instV3.store.navigatePage("results");
  assert(host.querySelectorAll(".wb-node-status-bar").length === 0, "Results SVG must emit ZERO .wb-node-status-bar left accent bars");
  const livePipeRect = host.querySelector('[data-node-id="rn-live"]').querySelector(".wb-node-rect");
  assert(livePipeRect && livePipeRect.classList.contains("wb-status-neutral"), "Results not-run pipeline node rect must carry wb-status-neutral");
  const notRunTrack = host.querySelector(".wb-svg-bar-track");
  assert(notRunTrack && notRunTrack.classList.contains("is-neutral") && notRunTrack.classList.contains("is-not-run"), "Not-run pipeline bar track must carry both .is-neutral and .is-not-run (Codex L2)");
  const outCluster = host.querySelector('[data-cluster-id="rs-out"]');
  const verClusterV3 = host.querySelector('[data-cluster-id="rs-ver"]');
  assert(outCluster && !outCluster.classList.contains("wb-status-stop") && outCluster.textContent.includes("1 ready"), "Non-verification Deliverables cluster on Results must stay intact when verification is stale");
  assert(verClusterV3 && verClusterV3.classList.contains("wb-status-stop") && verClusterV3.textContent.includes("stale-needs-rerun"), "Verification Checks cluster on Results must downgrade when stale");
  const outputsLedger = host.querySelector('[data-ledger-id="l-res-outputs"]');
  const verLedgerV3 = host.querySelector('[data-ledger-id="l-res-ver"]');
  const covLedgerV3 = host.querySelector('[data-ledger-id="l-res-cov"]');
  assert(outputsLedger && !outputsLedger.textContent.includes("stale-needs-rerun") && outputsLedger.textContent.includes("ready"), "Results 'outputs' ledger must NEVER be downgraded by stale verification receipts");
  assert(outputsLedger.querySelector(".wb-brand-icon-inline") !== null, "Results ledger row with brandIcon must render inline brand icon");
  assert(verLedgerV3 && verLedgerV3.textContent.includes("stale-needs-rerun") && !verLedgerV3.textContent.includes("476 passed") && verLedgerV3.textContent.includes("stale (recorded: 476)"), "Stale R3 verification ledger must strip unqualified '476 passed' metric (Codex B1)");
  assert(covLedgerV3 && !covLedgerV3.textContent.includes("stale-needs-rerun") && covLedgerV3.textContent.includes("passed"), "Historical R3b coverage mirror ledger must preserve its recorded state when only verification ledger is stale (Request 5 staleness isolation)");
  const verdictCards = host.querySelectorAll(".wb-verdict-card");
  const verdictCard = verdictCards[0];
  assert(verdictCard && verdictCard.classList.contains("wb-status-stop") && verdictCard.querySelector(".wb-brand-icon-inline") !== null, "Stale .wb-verdict-card must carry wb-status-stop and render optional brandIcon (Codex B5)");
  const verdictSummary = verdictCard.querySelector(".wb-verdict-summary");
  assert(verdictSummary && verdictSummary.textContent.includes("Historical verdict from @stale999") && !verdictSummary.textContent.includes("PASS (ACCEPT)"), "Stale R4 verdict summary must neutralize leading PASS (ACCEPT) and frame historically (Codex B1)");
  const prefixOnlyCard = verdictCards[1];
  const prefixOnlySummary = prefixOnlyCard && prefixOnlyCard.querySelector(".wb-verdict-summary");
  assert(
    prefixOnlySummary &&
      prefixOnlySummary.textContent === "Historical verdict from @stale999 (rerun required for @abc1234)." &&
      !prefixOnlySummary.textContent.includes("PASS (ACCEPT)"),
    "Stale R4 verdict with prefix-only summary 'PASS (ACCEPT):' must emit only historical notice without restoring original prefix (Codex Iter-2 Low B1; got: " +
      (prefixOnlySummary && prefixOnlySummary.textContent) +
      ")"
  );

  // 11) Request 5 Behavioral Contracts:
  //     - Optional `topic` page + rail topicTitle grouping + zero `.wb-rail-footer`
  //     - Dogfood Bug #4: SVG container label bounded/truncated cleanly against right badge
  //     - Dogfood Bug #1: `prose-diff` Parity panel renders `afterCode` on initial "prose" view + suppresses duplicate title/Inspect
  //     - Discussion: omitted empty `Revisit if`, open gate stays expanded, stance `formatAgentAttribution`
  //     - Plan: topological wave X columns (parallel wave-0 tasks share X, dependent wave-1 strictly to the right),
  //       zero milestone boxes, omitted Milestone column when milestones omitted, 3-line `.wb-node-agent-label`,
  //       and `skipped-cowork` renders "Direct Execution" badge WITH tasks intact
  //     - Results: historical `variant: "reviews"` preserves older commits WITHOUT `stale-needs-rerun`,
  //       renders default columns + `formatAgentAttribution`, compact mode `.is-compact` hides search & 1-option chips,
  //       and `row.metric` renders as quiet `.wb-row-meta` (NOT `.wb-chip`)
  //     - Feedback drawer: plain labels ("Feedback history", "Endorse option", "Report a difference") + `.wb-feedback-reminder`
  windowObj.location.hash = "";
  const v5Snap = {
    schemaVersion: "3.0.0",
    sessionId: "sess-v5",
    topicId: "topic-v5",
    projectTitle: "Request 5 Minimalism Probe",
    activeRev: "r1",
    revisions: [
      {
        revId: "r1",
        label: "r1",
        commit: "head999",
        generatedAt: "2026-12-04T01:00:00Z",
        provenance: { rev: "r1", commit: "head999", verified: true },
        summary: {
          pinnedGoal: "Verify Request 5 minimalism, topological DAG, AgentAttribution, and historical reviews.",
          deltaSinceRev: "r0",
          delta: [{ kind: "changed", title: "Token verify", detail: "Updated `auth.ts`." }],
        },
        targets: {
          overview: { targetId: "overview", pageId: "overview", artifactId: "p-ov", kind: "page", label: "Overview" },
          "topic-auth": { targetId: "topic-auth", pageId: "topic-auth", artifactId: "p-top", kind: "page", label: "Auth Flows" },
          "design-auth": { targetId: "design-auth", pageId: "design-auth", artifactId: "p-des", kind: "page", label: "Auth Design" },
          "design-core": { targetId: "design-core", pageId: "design-core", artifactId: "p-dcore", kind: "page", label: "Core Design" },
          "design-storage": { targetId: "design-storage", pageId: "design-storage", artifactId: "p-dstore", kind: "page", label: "Storage Design" },
          discussion: { targetId: "discussion", pageId: "discussion", artifactId: "p-disc", kind: "page", label: "Discussion" },
          "plan-dag": { targetId: "plan-dag", pageId: "plan-dag", artifactId: "p-plan", kind: "page", label: "Plan" },
          "plan-cowork": { targetId: "plan-cowork", pageId: "plan-cowork", artifactId: "p-cowork", kind: "page", label: "Direct Plan" },
          results: { targetId: "results", pageId: "results", artifactId: "p-res", kind: "page", label: "Results" },
          "t-par": { targetId: "t-par", pageId: "design-auth", artifactId: "a-par", kind: "parity", label: "Auth Parity" },
          "t-open-g": { targetId: "t-open-g", pageId: "discussion", artifactId: "a-og", kind: "gate", label: "Token TTL" },
          "t-locked-norev": { targetId: "t-locked-norev", pageId: "discussion", artifactId: "a-lg", kind: "gate", label: "Hash Algo" },
          "t-w0a": { targetId: "t-w0a", pageId: "plan-dag", artifactId: "a-p", kind: "task", label: "Schema" },
          "t-w0b": { targetId: "t-w0b", pageId: "plan-dag", artifactId: "a-p", kind: "task", label: "Docs" },
          "t-w1": { targetId: "t-w1", pageId: "plan-dag", artifactId: "a-p", kind: "task", label: "Bundle" },
          "t-cw1": { targetId: "t-cw1", pageId: "plan-cowork", artifactId: "a-cw", kind: "task", label: "Hotfix" },
          "t-rev-1": { targetId: "t-rev-1", pageId: "results", artifactId: "a-rev", kind: "verdict", label: "Review 01" },
          "t-rev-2": { targetId: "t-rev-2", pageId: "results", artifactId: "a-rev", kind: "verdict", label: "Review 02" },
          "t-ver-ok": { targetId: "t-ver-ok", pageId: "results", artifactId: "a-vok", kind: "check", label: "Unit" },
        },
        pages: [
          {
            pageId: "overview",
            kind: "overview",
            pageCode: "Index",
            status: "Current",
            title: "Overview",
            sections: [
              {
                id: "s-ov-delta",
                sheetNo: "02",
                title: "Changes since r0",
                kind: "overview-summary",
              },
            ],
          },
          {
            pageId: "topic-auth",
            kind: "topic",
            topicTitle: "Authentication",
            pageCode: "T1",
            status: "Current",
            title: "Auth Flows",
            sections: [
              {
                id: "s-top-fig",
                sheetNo: "A1",
                title: "Auth Zones",
                kind: "figure",
                diagram: {
                  id: "d-top-bug4",
                  title: "Auth Zones",
                  width: 420,
                  height: 160,
                  containers: [
                    {
                      id: "c-long",
                      label: "Extremely Long Architectural Container Heading That Would Otherwise Collide With Badge",
                      badge: "ZONE-01",
                      x: 10,
                      y: 10,
                      w: 240,
                      h: 130,
                      level: 2,
                    },
                  ],
                  nodes: [
                    { id: "tn-1", label: "Gateway", x: 30, y: 50, w: 140, h: 64 },
                  ],
                  edges: [],
                },
              },
            ],
          },
          {
            pageId: "design-auth",
            kind: "design",
            topicTitle: "Authentication",
            pageCode: "D1",
            status: "Current",
            title: "Auth Design",
            sections: [
              {
                id: "s-par-v5",
                sheetNo: "D1.1",
                title: "Auth Parity",
                kind: "parity",
                targetId: "t-par",
                parity: {
                  parityId: "par-v5",
                  targetId: "t-par",
                  title: "Auth Parity",
                  mode: "prose-diff",
                  language: "typescript",
                  beforeProse: "Unsigned requests passed through unchecked.",
                  afterProse: "Verify token signature before dispatch.",
                  beforeCode: "function auth() { return true; }",
                  afterCode: "function auth(tok: string) { return verify(tok); }",
                },
              },
            ],
          },
          {
            pageId: "design-core",
            kind: "design",
            pageCode: "D2",
            status: "Current",
            title: "Core Design",
            sections: [],
          },
          {
            pageId: "design-storage",
            kind: "design",
            pageCode: "D3",
            status: "Current",
            title: "Storage Design",
            sections: [],
          },
          {
            pageId: "discussion",
            kind: "discussion",
            pageCode: "C",
            status: "Current",
            title: "Discussion",
            sections: [
              {
                id: "s-open-g",
                sheetNo: "C1",
                title: "Token TTL",
                kind: "decision-gate",
                targetId: "t-open-g",
                gate: {
                  gateId: "g-open-v5",
                  targetId: "t-open-g",
                  title: "Token TTL",
                  question: "What TTL should short-lived tokens use?",
                  disposition: "open",
                  options: [
                    { optionId: "opt-15m", label: "15 minutes", pros: ["Tight blast radius"], cons: ["More refreshes"], recommended: true },
                    { optionId: "opt-1h", label: "1 hour", pros: ["Fewer refreshes"], cons: ["Longer window"] },
                  ],
                  stances: [
                    {
                      participant: "Security",
                      agent: { type: "reviewer", model: "gpt-5.4", effort: "high", verified: true },
                      note: "Prefer 15 minutes.",
                      prefersOptionId: "opt-15m",
                    },
                  ],
                },
              },
              {
                id: "s-locked-norev",
                sheetNo: "C2",
                title: "Hash Algo",
                kind: "decision-gate",
                targetId: "t-locked-norev",
                gate: {
                  gateId: "g-locked-norev",
                  targetId: "t-locked-norev",
                  title: "Hash Algo",
                  question: "Which hash?",
                  disposition: "locked",
                  selectedOptionId: "opt-argon",
                  rationale: "Argon2id is memory-hard.",
                  decisionSource: "discussion-02",
                  options: [
                    { optionId: "opt-argon", label: "Argon2id", pros: ["Memory-hard"], cons: ["CPU cost"] },
                  ],
                },
              },
            ],
          },
          {
            pageId: "plan-dag",
            kind: "plan",
            pageCode: "P1",
            status: "Current",
            title: "Plan",
            sections: [
              {
                id: "s-plan-topo",
                sheetNo: "P1",
                title: "Topological Graph",
                kind: "task-graph",
                graph: {
                  graphId: "g-topo-v5",
                  title: "Topological Graph",
                  // Intentionally omit milestones to prove task-first Plan works with zero milestones
                  tasks: [
                    {
                      taskId: "T1",
                      targetId: "t-w0a",
                      title: "Schema",
                      status: "done",
                      dependsOn: [],
                      receiptCommit: "aaa1111222",
                      agent: { type: "developer", model: "claude-sonnet-4-6", effort: "high", verified: true },
                    },
                    {
                      taskId: "T2",
                      targetId: "t-w0b",
                      title: "Docs",
                      status: "in-progress",
                      dependsOn: [],
                      agent: { type: "author", model: "unverified", effort: "unverified", verified: false },
                    },
                    {
                      taskId: "T3",
                      targetId: "t-w1",
                      title: "Bundle",
                      status: "queued",
                      dependsOn: ["T1", "T2"],
                      agent: { type: "developer", model: "gpt-5.4", effort: "unverified", verified: false },
                    },
                  ],
                },
              },
            ],
          },
          {
            pageId: "plan-cowork",
            kind: "plan",
            pageCode: "P2",
            status: "Current",
            title: "Direct Plan",
            sections: [
              {
                id: "s-plan-cw",
                sheetNo: "P2",
                title: "Direct Tasks",
                kind: "task-graph",
                graph: {
                  graphId: "g-cw-v5",
                  title: "Direct Tasks",
                  planningMode: "skipped-cowork",
                  tasks: [
                    {
                      taskId: "C1",
                      targetId: "t-cw1",
                      title: "Hotfix",
                      status: "done",
                      dependsOn: [],
                      agent: { type: "developer", model: "claude-sonnet-4-6", effort: "medium", verified: true },
                    },
                  ],
                },
              },
            ],
          },
          {
            pageId: "results",
            kind: "results",
            pageCode: "R",
            status: "Current",
            title: "Results",
            sections: [
              {
                id: "s-res-reviews",
                sheetNo: "R1",
                title: "Review History",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-res-reviews",
                  title: "Review History",
                  variant: "reviews",
                  rows: [
                    {
                      rowId: "review-01",
                      targetId: "t-rev-1",
                      title: "Engine Review",
                      category: "Engine",
                      status: "ACCEPT",
                      commit: "oldrev111", // older historical commit MUST NOT turn stale-needs-rerun!
                      agent: { type: "reviewer", model: "gpt-5.4", effort: "high", verified: true },
                      evidence: "All invariants verified.",
                      fields: { iterations: 2, subject: "engine-core" },
                    },
                    {
                      rowId: "review-02",
                      targetId: "t-rev-2",
                      title: "Middleware Review",
                      category: "Auth",
                      status: "REVISE",
                      commit: "8f3c21a9",
                      agent: { type: "reviewer", model: "gemini-3.1-pro", effort: "high", verified: true },
                      evidence: "Checked auth path.",
                      fields: { iterations: 3, subject: "auth-middleware" },
                    },
                  ],
                },
              },
              {
                id: "s-res-ver-ok",
                sheetNo: "R2",
                title: "Current Verification",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-res-ver-ok",
                  title: "Current Verification",
                  variant: "verification",
                  subjectCommit: "head999",
                  rows: [
                    {
                      rowId: "V1",
                      targetId: "t-ver-ok",
                      title: "Unit Suite",
                      metric: "53 / 53 passed",
                      status: "passed",
                      commit: "head999",
                    },
                  ],
                },
              },
            ],
          },
        ],
        feedbackDispositions: [],
      },
    ],
  };

  const instV5 = engine.mount(v5Snap, host);

  // Rail: zero .wb-rail-footer, canonical order puts topic right after overview, shared topicTitle renders .wb-rail-group-label,
  // AND Codex F6: design-auth inside Authentication Topic group is NOT duplicated in the general Design group!
  assert(host.querySelector(".wb-rail-footer") === null, "Rail must NOT render noisy .wb-rail-footer target counter");
  const v5RailPages = host.querySelectorAll(".wb-rail-item").map((b) => b.getAttribute("data-wb-page"));
  assert(
    JSON.stringify(v5RailPages) === JSON.stringify(["overview", "topic-auth", "design-auth", "design-core", "design-storage", "discussion", "plan-dag", "plan-cowork", "results"]),
    "Rail must place topic group before general Design group with zero duplicate pageIds (Codex F6; got: " + JSON.stringify(v5RailPages) + ")"
  );
  assert(new Set(v5RailPages).size === v5RailPages.length, "Every pageId must appear strictly once in navigation rail (Codex F6)");
  const railGroupLabels = host.querySelectorAll(".wb-rail-group-label").map((g) => g.textContent);
  assert(railGroupLabels.includes("Authentication") && railGroupLabels.includes("Design"), "Rail must render both Authentication topic group and ungrouped Design group");

  // Overview F10a: Changes since r0 sheet must suppress duplicate inner <h3>Changes since r0</h3>
  const deltaSheet = host.querySelector('[data-wb-section="s-ov-delta"]');
  assert(deltaSheet !== null && deltaSheet.querySelector(".wb-delta-block").querySelector(".wb-card-title") === null, "Overview 'Changes since r0' sheet must NOT emit duplicate inner h3 heading (Codex F10a)");
  assert(deltaSheet.querySelector(".wb-delta-detail").innerHTML.includes('<code class="wb-inline-code">auth.ts</code>'), "Overview delta rows must still render cleanly");

  // Topic page: Dogfood Bug #4 container label truncation + suppressed duplicate .wb-figure-title inside .wb-sheet
  instV5.store.navigatePage("topic-auth");
  assert(host.querySelector(".wb-figure-title") === null, "Figure inside .wb-sheet with title must suppress duplicate .wb-figure-title");
  assert(host.querySelector(".wb-diagram-svg").getAttribute("aria-label") === "Auth Zones", "Figure SVG must retain aria-label even when toolbar title is suppressed");
  const contLabel = host.querySelector(".wb-container-label");
  assert(contLabel && contLabel.textContent.includes("…") && contLabel.textContent.length < 36, "Long SVG container label beside badge must be bounded & ellipsized (Dogfood Bug #4; got: " + (contLabel && contLabel.textContent) + ")");

  // Design page: Dogfood Bug #1 prose-diff initial "prose" view renders afterCode + Antigravity F4 button highlight sync + suppresses duplicate h3 & Inspect
  instV5.store.navigatePage("design-auth");
  const parityEl = host.querySelector(".wb-parity-panel");
  assert(parityEl && parityEl.querySelector(".wb-card-title") === null, "Parity panel inside titled .wb-sheet must suppress duplicate inner h3");
  assert(parityEl.querySelector(".wb-prose-diff") !== null, "prose-diff Parity panel with beforeProse/afterProse must open on prose-diff view");
  assert(parityEl.querySelector(".wb-code-pane") !== null && parityEl.querySelector(".wb-code-pane").textContent.includes("verify(tok)"), "prose-diff Parity panel must render afterCode on initial 'prose' view when code is omitted (Dogfood Bug #1)");
  const parityBtnEls = parityEl.querySelector(".wb-view-header").querySelectorAll("button");
  const parityHeaderBtns = parityBtnEls.map((b) => b.textContent);
  assert(!parityHeaderBtns.includes("Inspect"), "Parity panel inside .wb-sheet with Inspect must suppress duplicate Inspect button");
  const btnBeforePar = parityBtnEls.find((b) => b.textContent === "Before");
  const btnAfterPar = parityBtnEls.find((b) => b.textContent === "After");
  const btnProsePar = parityBtnEls.find((b) => b.textContent === "Prose Diff");
  assert(
    btnProsePar && btnProsePar.classList.contains("wb-btn-primary") && btnProsePar.getAttribute("aria-pressed") === "true" &&
      btnAfterPar && btnAfterPar.classList.contains("wb-btn-ghost") && btnAfterPar.getAttribute("aria-pressed") === "false" &&
      btnBeforePar && btnBeforePar.classList.contains("wb-btn-ghost") && btnBeforePar.getAttribute("aria-pressed") === "false",
    "Initial prose-diff mode must highlight Prose Diff as wb-btn-primary and Before/After as wb-btn-ghost (Antigravity F4)"
  );
  btnAfterPar.click();
  assert(
    btnAfterPar.classList.contains("wb-btn-primary") && btnAfterPar.getAttribute("aria-pressed") === "true" &&
      btnProsePar.classList.contains("wb-btn-ghost") && btnProsePar.getAttribute("aria-pressed") === "false",
    "Clicking After in prose-diff Parity panel must sync button highlights cleanly (Antigravity F4)"
  );
  btnProsePar.click();
  assert(
    btnProsePar.classList.contains("wb-btn-primary") && btnProsePar.getAttribute("aria-pressed") === "true" &&
      btnAfterPar.classList.contains("wb-btn-ghost") && btnAfterPar.getAttribute("aria-pressed") === "false",
    "Clicking Prose Diff again must restore Prose Diff highlight (Antigravity F4)"
  );

  // Discussion page: open gate expanded + stance AgentAttribution; locked gate omits empty Revisit if & duplicate Inspect Decision
  instV5.store.navigatePage("discussion");
  const openSecV5 = host.querySelector('[data-wb-section="s-open-g"]');
  assert(openSecV5 && openSecV5.querySelector(".wb-decision-details") === null && openSecV5.querySelectorAll(".wb-option-card").length === 2, "Open decision gate must stay expanded (no <details> collapse)");
  assert(openSecV5.textContent.includes("reviewer · gpt-5.4 · high"), "Decision stance must format structured AgentAttribution");
  const lockedNoRevSec = host.querySelector('[data-wb-section="s-locked-norev"]');
  assert(lockedNoRevSec && lockedNoRevSec.querySelector(".wb-decision-details") !== null, "Settled locked gate must wrap details inside <details>");
  assert(lockedNoRevSec.querySelector(".wb-decision-meta-split") === null, "Locked gate without reversalEvidence must NOT emit empty 'Revisit if' block");
  const lockedGateBtns = lockedNoRevSec.querySelectorAll("button").map((b) => b.textContent);
  assert(!lockedGateBtns.includes("Inspect Decision"), "Decision gate inside .wb-sheet with Inspect must suppress duplicate 'Inspect Decision' button");

  // Plan page: topological wave X columns + zero milestone containers + omitted Milestone column + 3-line .wb-node-agent-label
  instV5.store.navigatePage("plan-dag");
  assert(host.querySelectorAll(".wb-container").length === 0, "Topological Plan DAG must render ZERO milestone containers");
  const nT1 = host.querySelector('[data-node-id="T1"]');
  const nT2 = host.querySelector('[data-node-id="T2"]');
  const nT3 = host.querySelector('[data-node-id="T3"]');
  const xT1 = Number(nT1.querySelector(".wb-node-rect").getAttribute("x"));
  const xT2 = Number(nT2.querySelector(".wb-node-rect").getAttribute("x"));
  const xT3 = Number(nT3.querySelector(".wb-node-rect").getAttribute("x"));
  assert(xT1 === xT2 && xT3 > xT1, "Parallel wave-0 tasks T1/T2 must share X and dependent wave-1 T3 must sit strictly to the right (x=" + [xT1, xT2, xT3].join(",") + ")");
  assert(nT1.querySelector(".wb-node-agent-label").textContent === "developer · claude-sonnet-4-6 · high", "Attested task agent must render 'developer · claude-sonnet-4-6 · high' on line 3");
  assert(nT2.querySelector(".wb-node-agent-label").textContent === "author · unverified", "Unverified task agent must render 'author · unverified' on line 3");
  assert(nT3.querySelector(".wb-node-agent-label").textContent === "developer · gpt-5.4", "Model-only task agent must render 'developer · gpt-5.4' on line 3");
  const topoHeaders = host.querySelector(".wb-delivery-matrix").querySelectorAll("th").map((th) => th.textContent);
  assert(
    JSON.stringify(topoHeaders) === JSON.stringify(["Task", "Status", "Depends On", "Agent", "Commit"]),
    "Plan matrix without milestones must omit Milestone column (got: " + JSON.stringify(topoHeaders) + ")"
  );

  // Plan skipped-cowork page: "Direct Execution" badge AND tasks still rendered!
  instV5.store.navigatePage("plan-cowork");
  assert(host.querySelector(".wb-dag-stage").textContent.includes("Direct Execution"), "skippedCowork graph must show 'Direct Execution' badge");
  assert(host.querySelectorAll(".wb-matrix-row").length === 1 && host.querySelector('[data-node-id="C1"]') !== null, "skippedCowork graph with tasks must still render its DAG and matrix");

  // Results page: historical variant="reviews" preserves old commit + default columns + Codex F8 zero .wb-chip + model/subject search + compact mode on single-row verification
  instV5.store.navigatePage("results");
  const revLedgerV5 = host.querySelector('[data-ledger-id="l-res-reviews"]');
  assert(revLedgerV5 && !revLedgerV5.textContent.includes("stale-needs-rerun") && revLedgerV5.textContent.includes("ACCEPT") && revLedgerV5.textContent.includes("oldrev11"), "Historical variant='reviews' ledger must NOT downgrade older commits to stale-needs-rerun");
  assert(revLedgerV5.textContent.includes("reviewer · gpt-5.4 · high") && revLedgerV5.textContent.includes("reviewer · gemini-3.1-pro · high"), "Reviews ledger must format structured AgentAttribution in Reviewer column");
  const revCols = revLedgerV5.querySelectorAll("th").map((th) => th.textContent);
  assert(
    JSON.stringify(revCols) === JSON.stringify(["Review", "Scope", "Verdict", "Reviewed subject", "Iterations", "Reviewer", "Actions"]),
    "variant='reviews' ledger must use default review history columns (got: " + JSON.stringify(revCols) + ")"
  );
  // Codex F8: zero .wb-chip anywhere in variant="reviews" (toolbar uses .wb-review-filter-btn, Evidence uses .wb-row-meta)
  assert(revLedgerV5.querySelectorAll(".wb-review-filter-btn").length >= 2, "variant='reviews' multi-status toolbar must use minimal .wb-review-filter-btn buttons");
  assert(revLedgerV5.querySelectorAll(".wb-chip").length === 0, "variant='reviews' toolbar & rows must emit ZERO .wb-chip elements (Codex F8)");
  const revEvidenceBtn = revLedgerV5.querySelectorAll("button").find((b) => b.textContent === "Evidence");
  assert(revEvidenceBtn !== null, "Expected Evidence toggle button on review row");
  revEvidenceBtn.click();
  assert(revLedgerV5.querySelector(".wb-ledger-evidence") !== null && revLedgerV5.querySelectorAll(".wb-chip").length === 0, "Expanded variant='reviews' Evidence drawer must emit ZERO .wb-chip elements (Codex F8)");
  // Codex F8: search haystack matches displayed agent model ('gemini-3.1-pro') and subject ('auth-middleware')
  const revSearchInput = revLedgerV5.querySelector(".wb-ledger-search");
  assert(revSearchInput !== null, "Multi-status variant='reviews' ledger must expose search input");
  revSearchInput.value = "gemini-3.1-pro";
  revSearchInput.dispatchEvent({ type: "input" });
  const matchedGeminiRows = revLedgerV5.querySelectorAll(".wb-ledger-row");
  assert(matchedGeminiRows.length === 1 && matchedGeminiRows[0].textContent.includes("Middleware Review"), "Searching 'gemini-3.1-pro' in variant='reviews' must match the corresponding reviewer row (Codex F8; got " + matchedGeminiRows.length + ")");
  revSearchInput.value = "auth-middleware";
  revSearchInput.dispatchEvent({ type: "input" });
  assert(revLedgerV5.querySelectorAll(".wb-ledger-row").length === 1, "Searching reviewed subject 'auth-middleware' must match");
  revSearchInput.value = "";
  revSearchInput.dispatchEvent({ type: "input" });
  assert(revLedgerV5.querySelectorAll(".wb-ledger-row").length === 2, "Clearing search must restore both review rows");

  const verOkLedger = host.querySelector('[data-ledger-id="l-res-ver-ok"]');
  assert(verOkLedger && verOkLedger.classList.contains("is-compact") && verOkLedger.querySelector(".wb-ledger-search") === null, "Small single-facet ledger (<=5 rows) must activate .is-compact and hide search input");
  assert(verOkLedger.querySelector(".wb-row-meta") !== null && verOkLedger.querySelector(".wb-row-meta").textContent === "53 / 53 passed", "Row metric must render as quiet inline .wb-row-meta");
  assert(verOkLedger.querySelectorAll(".wb-chip").length === 0, "Row metric and compact ledger must NOT render .wb-chip clutter");

  // Feedback drawer: plain UI copy & single top reminder
  instV5.store.openFeedbackForTarget("t-ver-ok", "change");
  const fbDrawer = host.querySelector(".wb-feedback");
  assert(fbDrawer && fbDrawer.textContent.includes("Feedback history"), "Feedback drawer tab must say 'Feedback history'");
  assert(fbDrawer.querySelector(".wb-feedback-reminder") !== null, "Feedback drawer must show concise .wb-feedback-reminder");
  const intentOptions = fbDrawer.querySelectorAll("option").map((o) => o.textContent);
  assert(intentOptions.includes("Endorse option") && intentOptions.includes("Report a difference"), "Feedback intent select must use plain labels (got: " + JSON.stringify(intentOptions) + ")");

  // Codex F5: Plan focus bar topological readiness (never recommend queued task with unfinished prerequisite!)
  windowObj.location.hash = "";
  const f5Snap = {
    schemaVersion: "3.0.0",
    sessionId: "sess-f5",
    topicId: "topic-f5",
    projectTitle: "Plan Focus Bar Topology Probe",
    activeRev: "r1",
    revisions: [
      {
        revId: "r1",
        label: "r1",
        commit: "f5head1",
        generatedAt: "2026-12-04T02:00:00Z",
        summary: { pinnedGoal: "Verify topological Next selection." },
        targets: {
          "plan-order": { targetId: "plan-order", pageId: "plan-order", artifactId: "p-1", kind: "page", label: "Order" },
          "plan-wait": { targetId: "plan-wait", pageId: "plan-wait", artifactId: "p-2", kind: "page", label: "Wait" },
          "t-f5-1": { targetId: "t-f5-1", pageId: "plan-order", artifactId: "a-1", kind: "task", label: "Prereq" },
          "t-f5-2": { targetId: "t-f5-2", pageId: "plan-order", artifactId: "a-1", kind: "task", label: "Dependent" },
          "t-w-1": { targetId: "t-w-1", pageId: "plan-wait", artifactId: "a-2", kind: "task", label: "Deferred Prereq" },
          "t-w-2": { targetId: "t-w-2", pageId: "plan-wait", artifactId: "a-2", kind: "task", label: "Waiting Dependent" },
        },
        pages: [
          {
            pageId: "plan-order",
            kind: "plan",
            pageCode: "P1",
            status: "Current",
            title: "Topological Order",
            sections: [
              {
                id: "s-f5-ord",
                sheetNo: "P1",
                title: "Reversed Input Order",
                kind: "task-graph",
                graph: {
                  graphId: "g-f5-ord",
                  title: "Reversed Input Order",
                  // Intentionally list dependent T2 BEFORE prerequisite T1!
                  tasks: [
                    { taskId: "T2", targetId: "t-f5-2", title: "Dependent Task", status: "queued", dependsOn: ["T1"] },
                    { taskId: "T1", targetId: "t-f5-1", title: "Prerequisite Task", status: "queued", dependsOn: [] },
                  ],
                },
              },
            ],
          },
          {
            pageId: "plan-wait",
            kind: "plan",
            pageCode: "P2",
            status: "Current",
            title: "Waiting Prerequisites",
            sections: [
              {
                id: "s-f5-wait",
                sheetNo: "P2",
                title: "Unfinished Prerequisites",
                kind: "task-graph",
                graph: {
                  graphId: "g-f5-wait",
                  title: "Unfinished Prerequisites",
                  tasks: [
                    { taskId: "W1", targetId: "t-w-1", title: "Deferred Prereq", status: "deferred", dependsOn: [] },
                    { taskId: "W2", targetId: "t-w-2", title: "Waiting Dependent", status: "queued", dependsOn: ["W1"] },
                  ],
                },
              },
            ],
          },
        ],
        feedbackDispositions: [],
      },
    ],
  };
  const instF5 = engine.mount(f5Snap, host);
  const f5OrderFocus = host.querySelector(".wb-plan-focus-bar");
  assert(
    f5OrderFocus && f5OrderFocus.textContent.includes("Next: T1 Prerequisite Task") && !f5OrderFocus.textContent.includes("Next: T2"),
    "Plan focus bar must recommend topologically ready T1 instead of raw-order dependent T2 (Codex F5; got: " + (f5OrderFocus && f5OrderFocus.textContent) + ")"
  );
  instF5.store.navigatePage("plan-wait");
  const f5WaitFocus = host.querySelector(".wb-plan-focus-bar");
  assert(
    f5WaitFocus && f5WaitFocus.textContent.includes("Waiting:") && !f5WaitFocus.textContent.includes("Next: W2"),
    "Plan focus bar must show Waiting state when queued tasks have unfinished prerequisites (Codex F5; got: " + (f5WaitFocus && f5WaitFocus.textContent) + ")"
  );

  // 12) Request 6 (Workbench v5) Behavioral Contracts:
  //     - Codebase Structure view (filter buttons with zero .wb-chip, dependency strip, search, Inspector click)
  //     - Official runtime icons (#wb-rt-claude, #wb-rt-antigravity, #wb-rt-codex, #wb-rt-grok) in Provenance, Plan DAG & table, Comparison, and Reviews
  //     - Sharp SVG rects (rx <= 3), semantic-only dashed strokes, 4-state status classes (.is-status-active/done/queued/blocked)
  //     - Overlap-free wire routing (distinct distributed port Y coordinates + staggered parallel corridors)
  windowObj.location.hash = "";
  const v6Snap = {
    schemaVersion: "3.0.0",
    sessionId: "sess-v6",
    topicId: "topic-v6",
    projectTitle: "Workbench v5 Probe",
    activeRev: "r1",
    revisions: [
      {
        revId: "r1",
        label: "r1",
        commit: "v6head11",
        generatedAt: "2026-12-04T04:50:00Z",
        provenance: { runtime: "antigravity", model: "gemini-3.1-pro", effort: "high", rev: "r1", commit: "v6head11", verified: true },
        summary: { pinnedGoal: "Verify v5 Codebase Structure, runtime icons, sharp boxes, 4-state SVG, and wire spacing." },
        targets: {
          "design-v6": { targetId: "design-v6", pageId: "design-v6", artifactId: "p-d", kind: "page", label: "Design" },
          "plan-v6": { targetId: "plan-v6", pageId: "plan-v6", artifactId: "p-p", kind: "page", label: "Plan" },
          "results-v6": { targetId: "results-v6", pageId: "results-v6", artifactId: "p-r", kind: "page", label: "Results" },
          "t-cb-mod-core": { targetId: "t-cb-mod-core", pageId: "design-v6", artifactId: "a-cb", kind: "module", label: "Core Module" },
          "t-cb-sym-router": { targetId: "t-cb-sym-router", pageId: "design-v6", artifactId: "a-cb", kind: "symbol", label: "Router" },
          "t-cb-m-dispatch": { targetId: "t-cb-m-dispatch", pageId: "design-v6", artifactId: "a-cb", kind: "method", label: "dispatch()" },
          "t-v6-t1": { targetId: "t-v6-t1", pageId: "plan-v6", artifactId: "a-p", kind: "task", label: "Build Core" },
          "t-v6-t2": { targetId: "t-v6-t2", pageId: "plan-v6", artifactId: "a-p", kind: "task", label: "Wire Engine" },
          "t-v6-t3": { targetId: "t-v6-t3", pageId: "plan-v6", artifactId: "a-p", kind: "task", label: "Queued Polish" },
          "t-v6-t4": { targetId: "t-v6-t4", pageId: "plan-v6", artifactId: "a-p", kind: "task", label: "Blocked Gate" },
          "t-v6-rev": { targetId: "t-v6-rev", pageId: "results-v6", artifactId: "a-r", kind: "verdict", label: "Codex Review" },
          "t-v6-rv1": { targetId: "t-v6-rv1", pageId: "results-v6", artifactId: "a-r", kind: "verdict", label: "Grok Verdict" },
        },
        pages: [
          {
            pageId: "design-v6",
            kind: "design",
            pageCode: "D1",
            status: "Current",
            title: "Design v5",
            sections: [
              {
                id: "s-v6-cb",
                sheetNo: "D1.1",
                title: "Codebase Structure",
                kind: "codebase-structure",
                codebaseStructure: {
                  id: "cb-v6",
                  title: "Codebase Structure",
                  summary: "Public modules, classes, interfaces, and methods.",
                  modules: [
                    {
                      id: "mod-core",
                      name: "Core",
                      path: "src/core/",
                      layer: "Engine",
                      targetId: "t-cb-mod-core",
                      symbols: [
                        {
                          id: "sym-router",
                          name: "Router",
                          kind: "class",
                          extends: "BaseDispatcher",
                          summary: "Dispatches commands deterministically.",
                          anchor: "src/core/router.ts:14",
                          targetId: "t-cb-sym-router",
                          methods: [
                            {
                              name: "dispatch",
                              signature: "(cmd: Command) => Promise<void>",
                              visibility: "public",
                              targetId: "t-cb-m-dispatch",
                            },
                            {
                              name: "resolveHook",
                              signature: "(name: string) => Hook | null",
                              visibility: "protected",
                            },
                          ],
                        },
                      ],
                    },
                    {
                      id: "mod-api",
                      name: "API",
                      path: "src/api/",
                      layer: "Surface",
                      dependsOn: ["mod-core"],
                      symbols: [
                        {
                          id: "sym-ctrl",
                          name: "ApiController",
                          kind: "interface",
                          summary: "External HTTP surface.",
                          anchor: "src/api/controller.ts:8",
                          methods: [
                            { name: "serve", signature: "(req: HttpRequest) => HttpResponse" },
                          ],
                        },
                      ],
                    },
                  ],
                },
              },
              {
                id: "s-v6-wires",
                sheetNo: "D1.2",
                title: "Multi-Wire Routing",
                kind: "figure",
                diagram: {
                  id: "d-v6-wires",
                  title: "Multi-Wire Routing",
                  width: 720,
                  height: 360,
                  containers: [
                    { id: "c-outer", label: "Outer Boundary", x: 10, y: 10, w: 680, h: 340, level: 1 },
                    { id: "c-inner", label: "Dashed Zone", x: 24, y: 36, w: 640, h: 300, level: 2, dashed: true },
                  ],
                  nodes: [
                    { id: "srcTop", label: "Scheduler", x: 40, y: 24, w: 160, h: 72, status: "done" },
                    { id: "src", label: "Dispatcher", x: 40, y: 140, w: 160, h: 90, status: "in-progress" },
                    { id: "dst1", label: "Worker A", x: 320, y: 40, w: 160, h: 72, status: "done" },
                    { id: "dst2", label: "Worker B", x: 320, y: 148, w: 160, h: 72, status: "queued" },
                    { id: "dst3", label: "Worker C", x: 320, y: 256, w: 160, h: 72, status: "blocked" },
                    { id: "sink", label: "Sink", x: 540, y: 148, w: 120, h: 90, status: "done" },
                  ],
                  edges: [
                    { id: "e-s1", from: "src", to: "dst1", fromSide: "right", toSide: "left" },
                    { id: "e-s2", from: "src", to: "dst2", fromSide: "right", toSide: "left" },
                    { id: "e-s3", from: "src", to: "dst3", fromSide: "right", toSide: "left" },
                    { id: "e-cross", from: "srcTop", to: "dst3", fromSide: "right", toSide: "left" },
                    { id: "e-1k", from: "dst1", to: "sink", fromSide: "right", toSide: "left" },
                    { id: "e-3k", from: "dst3", to: "sink", fromSide: "right", toSide: "left" },
                  ],
                },
              },
              {
                id: "s-v6-spec",
                sheetNo: "D1.3",
                title: "Runtime Comparison",
                kind: "specimen-grid",
                grid: {
                  gridId: "grid-v6",
                  title: "Runtime Comparison",
                  tiers: [],
                  runtimeComparisons: [
                    {
                      groupId: "rg-1",
                      label: "4 Official Runtimes",
                      variants: [
                        { runtime: "claude", label: "Claude Run", provenance: { runtime: "claude", model: "claude-opus-4-6", verified: true } },
                        { runtime: "antigravity", label: "Antigravity Run", provenance: { runtime: "antigravity", model: "gemini-3.1-pro", verified: true } },
                        { runtime: "codex", label: "Codex Run", provenance: { runtime: "codex", model: "gpt-5.4", verified: true } },
                        { runtime: "grok", label: "Grok Run", provenance: { runtime: "grok", model: "grok-4", verified: true } },
                      ],
                    },
                  ],
                },
              },
            ],
          },
          {
            pageId: "plan-v6",
            kind: "plan",
            pageCode: "P",
            status: "Current",
            title: "Plan v5",
            sections: [
              {
                id: "s-v6-plan",
                sheetNo: "P1",
                title: "Delivery Graph",
                kind: "task-graph",
                graph: {
                  graphId: "g-v6",
                  title: "Delivery Graph",
                  tasks: [
                    { taskId: "T1", targetId: "t-v6-t1", title: "Build Core", status: "done", dependsOn: [], agent: { type: "developer", runtime: "claude", model: "claude-sonnet-4-6", effort: "high", verified: true } },
                    { taskId: "T2", targetId: "t-v6-t2", title: "Wire Engine", status: "in-progress", dependsOn: ["T1"], agent: { type: "developer", runtime: "codex", model: "gpt-5.4", effort: "high", verified: true } },
                    { taskId: "T3", targetId: "t-v6-t3", title: "Queued Polish", status: "queued", dependsOn: ["T2"], agent: { type: "designer", runtime: "antigravity", model: "gemini-3.1-pro", effort: "medium", verified: true } },
                    { taskId: "T4", targetId: "t-v6-t4", title: "Blocked Gate", status: "blocked", dependsOn: ["T1"], agent: { type: "partner", runtime: "grok", model: "grok-4", effort: "high", verified: true } },
                  ],
                },
              },
            ],
          },
          {
            pageId: "results-v6",
            kind: "results",
            pageCode: "R",
            status: "Current",
            title: "Results v5",
            sections: [
              {
                id: "s-v6-reviews",
                sheetNo: "R1",
                title: "Review History",
                kind: "ledger",
                ledger: {
                  ledgerId: "l-v6-reviews",
                  title: "Review History",
                  variant: "reviews",
                  rows: [
                    {
                      rowId: "r-codex",
                      targetId: "t-v6-rev",
                      title: "Engine Audit",
                      category: "Engine",
                      status: "ACCEPT",
                      commit: "v6head11",
                      agent: { type: "reviewer", runtime: "codex", model: "gpt-5.4", effort: "high", verified: true },
                      fields: { iterations: 1 },
                    },
                  ],
                },
              },
              {
                id: "s-v6-verdicts",
                sheetNo: "R2",
                title: "Verdicts",
                kind: "review-verdicts",
                subjectCommit: "v6head11",
                verdicts: [
                  {
                    verdictId: "v-grok",
                    targetId: "t-v6-rv1",
                    reviewer: "Partner Reviewer",
                    scope: "Security",
                    verdict: "ACCEPT",
                    subjectCommit: "v6head11",
                    summary: "Looks clean.",
                    agent: { type: "partner", runtime: "grok", model: "grok-4", effort: "high", verified: true },
                  },
                ],
              },
            ],
          },
        ],
        feedbackDispositions: [],
      },
    ],
  };

  const instV6 = engine.mount(v6Snap, host);

  // 1) Provenance stamp in Title Block renders official Antigravity runtime icon (#wb-rt-antigravity)
  const provStampV6 = host.querySelector(".wb-provenance");
  const topbarProvUse = provStampV6 && provStampV6.querySelector(".wb-runtime-ico") && provStampV6.querySelector(".wb-runtime-ico").querySelector("use");
  assert(topbarProvUse && topbarProvUse.getAttribute("href") === "#wb-rt-antigravity", "Provenance stamp must render #wb-rt-antigravity runtime icon");

  // 2) Codebase Structure view: filter buttons (zero .wb-chip), dep strip, module->symbol->method, search & Inspector click
  const cbRoot = host.querySelector(".wb-codebase-structure");
  assert(cbRoot !== null, "Codebase Structure section must render .wb-codebase-structure");
  assert(cbRoot.querySelectorAll(".wb-chip").length === 0, "Codebase Structure must emit ZERO .wb-chip elements");
  assert(cbRoot.querySelectorAll(".wb-cb-filter-btn").length >= 3, "Codebase Structure must render plain .wb-cb-filter-btn controls");
  assert(cbRoot.querySelector(".wb-cb-dep-strip") !== null && cbRoot.querySelector(".wb-cb-dep-strip").textContent.includes("API") && cbRoot.querySelector(".wb-cb-dep-strip").textContent.includes("Core"), "Codebase Structure must render Module Dependency Strip (API -> Core)");
  assert(cbRoot.querySelectorAll(".wb-cb-module").length === 2, "Codebase Structure must start with 2 modules");
  const cbMethodEls = cbRoot.querySelectorAll(".wb-cb-method");
  assert(cbMethodEls.length === 3, "Expected 3 public/protected methods across 2 modules");
  assert(cbMethodEls[0].textContent.includes("+") && cbMethodEls[0].textContent.includes("dispatch") && cbMethodEls[1].textContent.includes("#") && cbMethodEls[1].textContent.includes("resolveHook"), "Methods must render + (public) and # (protected) visibility prefixes with names");
  // Search by method signature filters down to 1 module
  const cbSearch = cbRoot.querySelector(".wb-cb-search");
  cbSearch.value = "HttpResponse";
  cbSearch.dispatchEvent({ type: "input" });
  assert(cbRoot.querySelectorAll(".wb-cb-module").length === 1 && cbRoot.querySelector(".wb-cb-module").getAttribute("data-module-id") === "mod-api", "Codebase Structure search must match method signature ('HttpResponse')");
  cbSearch.value = "";
  cbSearch.dispatchEvent({ type: "input" });
  // Layer filter button filters cleanly
  const engineLayerBtn = cbRoot.querySelector('[data-cb-filter="layer:Engine"]');
  assert(engineLayerBtn !== null, "Expected layer:Engine filter button");
  engineLayerBtn.click();
  assert(cbRoot.querySelectorAll(".wb-cb-module").length === 1 && cbRoot.querySelector(".wb-cb-module").getAttribute("data-module-id") === "mod-core", "Clicking Engine layer filter must show only Core module");
  // Clicking method opens Inspector on t-cb-m-dispatch
  cbRoot.querySelector('[data-target-id="t-cb-m-dispatch"]').click();
  assert(instV6.store.getState().selectedTargetId === "t-cb-m-dispatch" && instV6.store.getState().inspectorOpen === true, "Clicking Codebase Structure method must select target and open Inspector");

  // 3) Sharp SVG rects (rx <= 3), semantic-only dashed strokes, 4-state status classes & overlap-free wire routing!
  const wireSec = host.querySelector('[data-wb-section="s-v6-wires"]');
  const wireRectsV6 = wireSec.querySelectorAll("rect");
  assert(wireRectsV6.length >= 7 && wireRectsV6.every((r) => Number(r.getAttribute("rx") || "0") <= 3), "All SVG rects must have sharp corner radius rx <= 3");
  const outerContRect = wireSec.querySelectorAll(".wb-container-rect")[0];
  const innerContRect = wireSec.querySelectorAll(".wb-container-rect")[1];
  assert(outerContRect.getAttribute("rx") === "3" && !outerContRect.classList.contains("is-dashed"), "Outer level-1 container must use rx=3 and solid stroke when dashed is not set");
  assert(innerContRect.getAttribute("rx") === "2" && innerContRect.classList.contains("is-dashed"), "Inner level-2 container with dashed=true must use rx=2 and .is-dashed");
  const v6SrcNode = wireSec.querySelector('[data-node-id="src"]');
  const v6Dst1Node = wireSec.querySelector('[data-node-id="dst1"]');
  const v6Dst2Node = wireSec.querySelector('[data-node-id="dst2"]');
  const v6Dst3Node = wireSec.querySelector('[data-node-id="dst3"]');
  assert(v6SrcNode.classList.contains("is-status-active") && !v6SrcNode.querySelector(".wb-node-rect").classList.contains("is-dashed"), "Active node must carry .is-status-active with solid stroke");
  assert(v6Dst1Node.classList.contains("is-status-done") && !v6Dst1Node.querySelector(".wb-node-rect").classList.contains("is-dashed"), "Done node must carry .is-status-done with solid stroke");
  assert(v6Dst2Node.classList.contains("is-status-queued") && v6Dst2Node.querySelector(".wb-node-rect").classList.contains("is-dashed"), "Queued node must carry .is-status-queued AND semantic .is-dashed stroke");
  assert(v6Dst3Node.classList.contains("is-status-blocked") && !v6Dst3Node.querySelector(".wb-node-rect").classList.contains("is-dashed"), "Blocked node must carry .is-status-blocked with solid stroke");

  // Port-offset distribution: edges e-s1, e-s2, e-s3 exiting 'src' right side must have 3 strictly distinct exit Y coords!
  const parseMoveY = (d) => {
    const m = /^M\s+([0-9.-]+)\s+([0-9.-]+)/.exec(d || "");
    return m ? Number(m[2]) : NaN;
  };
  const yS1 = parseMoveY(wireSec.querySelector('[data-edge-id="e-s1"]').getAttribute("d"));
  const yS2 = parseMoveY(wireSec.querySelector('[data-edge-id="e-s2"]').getAttribute("d"));
  const yS3 = parseMoveY(wireSec.querySelector('[data-edge-id="e-s3"]').getAttribute("d"));
  assert(yS1 < yS2 && yS2 < yS3, "Multi-edge port-offset distribution must emit strictly ordered distinct exit Y coords (got: " + [yS1, yS2, yS3].join(", ") + ")");
  // Parallel corridor staggering: edges e-s1 (y:[76,167]) and e-cross (y:[60,283]) share default midX=260 with overlapping Y spans -> must stagger by >= 10px!
  const extractMidX = (d) => {
    const nums = Array.from((d || "").matchAll(/[ML]\s+([0-9.-]+)\s+([0-9.-]+)/g)).map((m) => Number(m[1]));
    return nums.length >= 2 ? nums[1] : NaN;
  };
  const mid1 = extractMidX(wireSec.querySelector('[data-edge-id="e-s1"]').getAttribute("d"));
  const midCross = extractMidX(wireSec.querySelector('[data-edge-id="e-cross"]').getAttribute("d"));
  assert(!Number.isNaN(mid1) && !Number.isNaN(midCross) && Math.abs(mid1 - midCross) >= 10, "Parallel overlapping orthogonal corridors must stagger midX by >= 10px (got: " + mid1 + " vs " + midCross + ")");

  // 4) Specimen Multi-Runtime Comparison renders all 4 official runtime icons
  const specSecV6 = host.querySelector('[data-wb-section="s-v6-spec"]');
  const rtTabBtn = specSecV6.querySelectorAll("button").find((b) => b.textContent.includes("Multi-Runtime Comparison"));
  assert(rtTabBtn !== null, "Expected Multi-Runtime Comparison tab");
  rtTabBtn.click();
  const compRtHrefs = specSecV6.querySelectorAll(".wb-runtime-ico").map((s) => s.querySelector("use").getAttribute("href"));
  for (const expectedRt of ["#wb-rt-claude", "#wb-rt-antigravity", "#wb-rt-codex", "#wb-rt-grok"]) {
    assert(compRtHrefs.includes(expectedRt), "Multi-Runtime Comparison must render official runtime icon " + expectedRt + " (got: " + JSON.stringify(compRtHrefs) + ")");
  }

  // 5) Plan page: DAG cards render official runtime icons beside .wb-node-agent-label + generous 94px height + data-task-status on table rows
  instV6.store.navigatePage("plan-v6");
  const planRtHrefs = host.querySelectorAll(".wb-node-runtime-ico").map((u) => u.getAttribute("href"));
  for (const expectedRt of ["#wb-rt-claude", "#wb-rt-codex", "#wb-rt-antigravity", "#wb-rt-grok"]) {
    assert(planRtHrefs.includes(expectedRt), "Plan DAG task cards must render " + expectedRt + " beside agent label (got: " + JSON.stringify(planRtHrefs) + ")");
  }
  const planRectT1 = host.querySelector('[data-node-id="T1"]').querySelector(".wb-node-rect");
  assert(Number(planRectT1.getAttribute("height")) === 94 && planRectT1.getAttribute("rx") === "2", "Plan DAG task cards must use generous 94px height and sharp rx=2");
  const planMatrixRowsV6 = host.querySelectorAll(".wb-matrix-row");
  assert(
    planMatrixRowsV6[0].getAttribute("data-task-status") === "done" &&
      planMatrixRowsV6[1].getAttribute("data-task-status") === "in-progress" &&
      planMatrixRowsV6[2].getAttribute("data-task-status") === "queued" &&
      planMatrixRowsV6[3].getAttribute("data-task-status") === "blocked",
    "Plan matrix rows must carry data-task-status attributes for 4-state styling"
  );
  assert(host.querySelector(".wb-delivery-matrix").querySelectorAll(".wb-runtime-ico").length === 4, "Plan delivery matrix must render runtime icons in Agent column");

  // 6) Results page: Review History table & R4 Review Verdicts render official runtime icons (#wb-rt-codex, #wb-rt-grok)
  instV6.store.navigatePage("results-v6");
  const resRtHrefs = host.querySelectorAll(".wb-runtime-ico").map((s) => s.querySelector("use").getAttribute("href"));
  assert(resRtHrefs.includes("#wb-rt-codex") && resRtHrefs.includes("#wb-rt-grok"), "Results reviews table & verdict cards must render official runtime icons (got: " + JSON.stringify(resRtHrefs) + ")");

  // 13) review-07 Regression Probes:
  //     - Antigravity F1: Plan DAG multi-wave obstacle bypass (T4 -> T8, T7 -> T8 around wave-3 T5) -> ZERO box intersections
  //     - Codex F1: Narrow 390px layout -> ZERO overlapping wire labels & ZERO collinear overlapping vertical wire segments
  //     - Codex F4: Reciprocal A <-> B parallel rails (non-superimposed) + strictly orthogonal waypoint preservation (zero diagonals)
  //     - Codex F6: Unified active-state pulse dot on status='active' & status='wait'
  const parseOrthogonalSegments = (d) => {
    const segs = [];
    const tokens = (d || "").match(/[MLQA][^MLQA]*/g) || [];
    let cx = 0;
    let cy = 0;
    for (const tok of tokens) {
      const cmd = tok[0];
      const nums = tok.slice(1).trim().split(/[\s,]+/).map(Number);
      if (cmd === "M") {
        cx = nums[0];
        cy = nums[1];
      } else if (cmd === "L") {
        segs.push({ x1: cx, y1: cy, x2: nums[0], y2: nums[1] });
        cx = nums[0];
        cy = nums[1];
      } else if (cmd === "Q") {
        cx = nums[2];
        cy = nums[3];
      } else if (cmd === "A") {
        cx = nums[5];
        cy = nums[6];
      }
    }
    return segs;
  };
  const segIntersectsBox = (seg, box) => {
    const pad = 1;
    const minX = Math.min(seg.x1, seg.x2);
    const maxX = Math.max(seg.x1, seg.x2);
    const minY = Math.min(seg.y1, seg.y2);
    const maxY = Math.max(seg.y1, seg.y2);
    if (Math.abs(seg.y1 - seg.y2) < 0.5) {
      // Horizontal segment strictly inside box interior
      return seg.y1 > box.y + pad && seg.y1 < box.y + box.h - pad && maxX > box.x + pad && minX < box.x + box.w - pad;
    }
    if (Math.abs(seg.x1 - seg.x2) < 0.5) {
      // Vertical segment strictly inside box interior
      return seg.x1 > box.x + pad && seg.x1 < box.x + box.w - pad && maxY > box.y + pad && minY < box.y + box.h - pad;
    }
    return true; // Any diagonal segment counts as failure
  };

  windowObj.location.hash = "";
  const r7Snap = {
    schemaVersion: "3.0.0",
    sessionId: "sess-r7",
    topicId: "topic-r7",
    projectTitle: "Review 07 Geometry Probe",
    activeRev: "r1",
    revisions: [
      {
        revId: "r1",
        label: "r1",
        commit: "r7head01",
        generatedAt: "2026-12-04T05:30:00Z",
        summary: { pinnedGoal: "Verify zero obstacle crossings, zero narrow collisions, reciprocal ports, and unified active pulse." },
        targets: {
          "plan-r7": { targetId: "plan-r7", pageId: "plan-r7", artifactId: "p-p", kind: "page", label: "Plan R7" },
          "design-r7": { targetId: "design-r7", pageId: "design-r7", artifactId: "p-d", kind: "page", label: "Design R7" },
          "t-r7-1": { targetId: "t-r7-1", pageId: "plan-r7", artifactId: "a-p", kind: "task", label: "T1" },
          "t-r7-2": { targetId: "t-r7-2", pageId: "plan-r7", artifactId: "a-p", kind: "task", label: "T2" },
          "t-r7-4": { targetId: "t-r7-4", pageId: "plan-r7", artifactId: "a-p", kind: "task", label: "T4" },
          "t-r7-7": { targetId: "t-r7-7", pageId: "plan-r7", artifactId: "a-p", kind: "task", label: "T7" },
          "t-r7-5": { targetId: "t-r7-5", pageId: "plan-r7", artifactId: "a-p", kind: "task", label: "T5" },
          "t-r7-8": { targetId: "t-r7-8", pageId: "plan-r7", artifactId: "a-p", kind: "task", label: "T8" },
        },
        pages: [
          {
            pageId: "plan-r7",
            kind: "plan",
            pageCode: "P",
            status: "Current",
            title: "Multi-Wave Plan",
            sections: [
              {
                id: "s-r7-plan",
                sheetNo: "P1",
                title: "Multi-Wave Bypass",
                kind: "task-graph",
                graph: {
                  graphId: "g-r7",
                  title: "Multi-Wave Bypass",
                  tasks: [
                    { taskId: "T1", targetId: "t-r7-1", title: "Wave 0", status: "done", dependsOn: [] },
                    { taskId: "T2", targetId: "t-r7-2", title: "Wave 1", status: "done", dependsOn: ["T1"] },
                    { taskId: "T4", targetId: "t-r7-4", title: "Wave 2 Top", status: "done", dependsOn: ["T2"] },
                    { taskId: "T7", targetId: "t-r7-7", title: "Wave 2 Bot", status: "done", dependsOn: ["T2"] },
                    { taskId: "T5", targetId: "t-r7-5", title: "Wave 3 Mid", status: "in-progress", dependsOn: ["T4"] },
                    { taskId: "T8", targetId: "t-r7-8", title: "Wave 4 Final", status: "queued", dependsOn: ["T4", "T5", "T7"] },
                  ],
                },
              },
            ],
          },
          {
            pageId: "design-r7",
            kind: "design",
            pageCode: "D1",
            status: "Current",
            title: "Geometry & Pulse",
            sections: [
              {
                id: "s-r7-recip",
                sheetNo: "S1",
                title: "Reciprocal & Waypoints",
                kind: "figure",
                diagram: {
                  id: "d-r7-recip",
                  title: "Reciprocal & Waypoints",
                  width: 720,
                  height: 320,
                  nodes: [
                    { id: "nA", label: "Node A", x: 40, y: 40, w: 160, h: 80, status: "active", stageIndex: 0 },
                    { id: "nB", label: "Node B", x: 320, y: 40, w: 160, h: 80, status: "wait", stageIndex: 1 },
                    { id: "nC", label: "Node C", x: 320, y: 180, w: 160, h: 80, status: "done", stageIndex: 2 },
                    { id: "nD", label: "Node D", x: 540, y: 180, w: 150, h: 80, status: "fail", stageIndex: 3 },
                  ],
                  edges: [
                    { id: "e-ab", from: "nA", to: "nB", fromSide: "right", toSide: "left", label: "req" },
                    { id: "e-ba", from: "nB", to: "nA", fromSide: "left", toSide: "right", label: "ack" },
                    { id: "e-ac-wp", from: "nA", to: "nC", fromSide: "right", toSide: "left", label: "raw", waypoints: [{ x: 260, y: 80 }, { x: 260, y: 220 }] },
                    { id: "e-ad-skip", from: "nA", to: "nD", fromSide: "bottom", toSide: "bottom", label: "normalize" },
                    { id: "e-bd-skip", from: "nB", to: "nD", fromSide: "right", toSide: "top", label: "pe-2" },
                  ],
                },
              },
            ],
          },
        ],
        feedbackDispositions: [],
      },
    ],
  };

  // A) Antigravity F1: Plan DAG multi-wave obstacle bypass (zero segments cut through T5!)
  const instR7 = engine.mount(r7Snap, host);
  const t5RectEl = host.querySelector('[data-node-id="T5"]').querySelector(".wb-node-rect");
  const t5Box = {
    x: Number(t5RectEl.getAttribute("x")),
    y: Number(t5RectEl.getAttribute("y")),
    w: Number(t5RectEl.getAttribute("width")),
    h: Number(t5RectEl.getAttribute("height")),
  };
  for (const bypassId of ["dag-T4-to-T8", "dag-T7-to-T8"]) {
    const pathEl = host.querySelector('[data-edge-id="' + bypassId + '"]');
    assert(pathEl !== null, "Expected multi-wave edge " + bypassId);
    const segs = parseOrthogonalSegments(pathEl.getAttribute("d"));
    assert(segs.length >= 3, "Expected multi-segment orthogonal bypass for " + bypassId);
    for (const seg of segs) {
      assert(!segIntersectsBox(seg, t5Box), "Antigravity F1: multi-wave Plan edge " + bypassId + " must NEVER intersect intermediate node T5 (seg=" + JSON.stringify(seg) + ", T5=" + JSON.stringify(t5Box) + ")");
    }
  }

  // B) Codex F4 + Codex F6 on desktop (1280px) Design page
  instR7.store.navigatePage("design-r7");
  // Codex F6: status='active' and status='wait' emit pulse dot & ring; literal status='fail' maps to wb-status-stop + is-status-blocked
  const nANode = host.querySelector('[data-node-id="nA"]');
  const nBNode = host.querySelector('[data-node-id="nB"]');
  const nDNode = host.querySelector('[data-node-id="nD"]');
  assert(nANode.classList.contains("is-status-active") && nANode.querySelector(".wb-live-pulse-dot") !== null && nANode.querySelector(".wb-live-pulse-ring") !== null, "Codex F6: status='active' must emit .is-status-active + pulse dot & ring");
  assert(nBNode.classList.contains("is-status-active") && nBNode.querySelector(".wb-live-pulse-dot") !== null && nBNode.querySelector(".wb-live-pulse-ring") !== null, "Codex F6: status='wait' must emit .is-status-active + pulse dot & ring");
  assert(nDNode.classList.contains("wb-status-stop") && nDNode.classList.contains("is-status-blocked") && nDNode.classList.contains("is-status-stop"), "Codex F6: literal status='fail' must map to wb-status-stop + is-status-blocked");
  // Codex F4: reciprocal A->B and B->A have distinct parallel Y coordinates (never superimposed!)
  const abSegs = parseOrthogonalSegments(host.querySelector('[data-edge-id="e-ab"]').getAttribute("d"));
  const baSegs = parseOrthogonalSegments(host.querySelector('[data-edge-id="e-ba"]').getAttribute("d"));
  assert(abSegs.length >= 1 && baSegs.length >= 1 && Math.abs(abSegs[0].y1 - baSegs[0].y1) >= 6, "Codex F4: reciprocal A->B and B->A must occupy distinct parallel rails (got y=" + abSegs[0].y1 + " vs " + baSegs[0].y1 + ")");
  // Codex F4: edge with explicit waypoints sharing port side must remain 100% strictly orthogonal (zero diagonals!)
  const wpSegs = parseOrthogonalSegments(host.querySelector('[data-edge-id="e-ac-wp"]').getAttribute("d"));
  assert(wpSegs.length >= 2 && wpSegs.every((s) => Math.abs(s.x1 - s.x2) < 0.5 || Math.abs(s.y1 - s.y2) < 0.5), "Codex F4: waypoint edge with port offset must produce ZERO diagonal segments (got: " + JSON.stringify(wpSegs) + ")");

  // C) Codex F1: Narrow 390px layout -> zero overlapping wire labels & zero collinear overlapping vertical wire segments!
  windowObj.innerWidth = 390;
  windowObj.location.hash = "";
  const instR7Narrow = engine.mount(r7Snap, host);
  instR7Narrow.store.navigatePage("design-r7");
  const narrowLabelBoxes = host.querySelectorAll(".wb-wire-label-bg").map((r) => ({
    x: Number(r.getAttribute("x")),
    y: Number(r.getAttribute("y")),
    w: Number(r.getAttribute("width")),
    h: Number(r.getAttribute("height")),
  }));
  assert(narrowLabelBoxes.length === 5, "Expected all 5 wire labels on narrow 390px layout (got " + narrowLabelBoxes.length + ")");
  for (let i = 0; i < narrowLabelBoxes.length; i++) {
    for (let j = i + 1; j < narrowLabelBoxes.length; j++) {
      const a = narrowLabelBoxes[i];
      const b = narrowLabelBoxes[j];
      const overlapX = a.x < b.x + b.w && a.x + a.w > b.x;
      const overlapY = a.y < b.y + b.h && a.y + a.h > b.y;
      assert(!(overlapX && overlapY), "Codex F1: Narrow 390px wire labels must NEVER overlap (" + JSON.stringify(a) + " vs " + JSON.stringify(b) + ")");
    }
  }
  const narrowVertSegs = [];
  for (const pEl of host.querySelectorAll(".wb-edge-path")) {
    const eid = pEl.getAttribute("data-edge-id");
    for (const s of parseOrthogonalSegments(pEl.getAttribute("d"))) {
      if (Math.abs(s.x1 - s.x2) < 0.5 && Math.abs(s.y1 - s.y2) > 4) {
        narrowVertSegs.push({ eid, x: s.x1, yMin: Math.min(s.y1, s.y2), yMax: Math.max(s.y1, s.y2) });
      }
    }
  }
  for (let i = 0; i < narrowVertSegs.length; i++) {
    for (let j = i + 1; j < narrowVertSegs.length; j++) {
      const a = narrowVertSegs[i];
      const b = narrowVertSegs[j];
      if (a.eid === b.eid) continue;
      const sameX = Math.abs(a.x - b.x) < 2;
      const overlapY = Math.min(a.yMax, b.yMax) > Math.max(a.yMin, b.yMin) + 2;
      assert(!(sameX && overlapY), "Codex F1: Narrow 390px vertical wire segments must NEVER overlap collinearly (" + JSON.stringify(a) + " vs " + JSON.stringify(b) + ")");
    }
  }
  // D) Codex F1 Round 2: ACTUAL examples/analytics-platform r2 S1 at 390px -> ZERO label-label, label-node, collinear-wire,
  //    AND ZERO label-to-unrelated-wire collisions (including 'ingest Parquet' vs pe-3)!
  const exampleHtmlPath = process.argv[3];
  if (exampleHtmlPath && fs.existsSync(exampleHtmlPath)) {
    const exHtml = fs.readFileSync(exampleHtmlPath, "utf8");
    const snapMatch = /<script\b[^>]*\bid="wb-snapshot-data"[^>]*>([\s\S]*?)<\/script>/.exec(exHtml);
    assert(snapMatch !== null, "Expected #wb-snapshot-data JSON in analytics-platform example");
    const exSnap = JSON.parse(snapMatch[1]);
    windowObj.innerWidth = 390;
    windowObj.location.hash = "";
    const instEx = engine.mount(exSnap, host);
    instEx.store.switchRevision("r2");
    const s1Page = exSnap.revisions.find((r) => r.revId === "r2").pages.find((p) =>
      p.sections.some((s) => s.sheetNo === "S1" && s.kind === "figure")
    );
    assert(s1Page !== null, "Expected S1 figure page in example r2");
    instEx.store.navigatePage(s1Page.pageId);
    const s1Sec = s1Page.sections.find((s) => s.sheetNo === "S1" && s.kind === "figure");
    const s1El = host.querySelector('[data-wb-section="' + s1Sec.id + '"]');
    assert(s1El !== null, "Expected rendered S1 section at 390px");

    const s1Labels = s1El.querySelectorAll(".wb-wire-label-group").map((lg) => {
      const r = lg.querySelector(".wb-wire-label-bg");
      return {
        edgeId: lg.getAttribute("data-label-edge-id"),
        text: lg.textContent,
        x: Number(r.getAttribute("x")),
        y: Number(r.getAttribute("y")),
        w: Number(r.getAttribute("width")),
        h: Number(r.getAttribute("height")),
      };
    });
    const s1Nodes = s1El.querySelectorAll(".wb-node-rect").map((r) => ({
      x: Number(r.getAttribute("x")),
      y: Number(r.getAttribute("y")),
      w: Number(r.getAttribute("width")),
      h: Number(r.getAttribute("height")),
    }));
    const s1Segs = [];
    for (const pEl of s1El.querySelectorAll(".wb-edge-path")) {
      const eid = pEl.getAttribute("data-edge-id");
      for (const s of parseOrthogonalSegments(pEl.getAttribute("d"))) {
        s1Segs.push({ eid, ...s });
      }
    }

    assert(s1Labels.length >= 4, "Expected S1 wire labels on 390px example (got " + s1Labels.length + ")");
    // 1. Zero label-to-label overlaps
    for (let i = 0; i < s1Labels.length; i++) {
      for (let j = i + 1; j < s1Labels.length; j++) {
        const a = s1Labels[i];
        const b = s1Labels[j];
        assert(!(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y), "Example 390px S1 label-label overlap: " + a.text + " vs " + b.text);
      }
    }
    // 2. Zero label-to-node overlaps
    for (const lbl of s1Labels) {
      for (const nb of s1Nodes) {
        assert(!(lbl.x < nb.x + nb.w && lbl.x + lbl.w > nb.x && lbl.y < nb.y + nb.h && lbl.y + lbl.h > nb.y), "Example 390px S1 label-node overlap: " + lbl.text + " vs " + JSON.stringify(nb));
      }
    }
    // 3. Zero label-to-unrelated-wire intersections (specifically catches 'ingest Parquet' vs pe-3!)
    for (const lbl of s1Labels) {
      for (const seg of s1Segs) {
        if (seg.eid === lbl.edgeId) continue;
        const hitH =
          Math.abs(seg.y1 - seg.y2) < 0.5 &&
          seg.y1 >= lbl.y &&
          seg.y1 <= lbl.y + lbl.h &&
          Math.max(seg.x1, seg.x2) >= lbl.x &&
          Math.min(seg.x1, seg.x2) <= lbl.x + lbl.w;
        const hitV =
          Math.abs(seg.x1 - seg.x2) < 0.5 &&
          seg.x1 >= lbl.x &&
          seg.x1 <= lbl.x + lbl.w &&
          Math.max(seg.y1, seg.y2) >= lbl.y &&
          Math.min(seg.y1, seg.y2) <= lbl.y + lbl.h;
        assert(
          !(hitH || hitV),
          "Codex F1: Example 390px S1 label '" + lbl.text + "' (" + lbl.edgeId + ") must NOT intersect unrelated edge " + seg.eid + " (lbl=" + JSON.stringify(lbl) + ", seg=" + JSON.stringify(seg) + ")"
        );
      }
    }
    // 4. Zero collinear overlapping vertical wire segments
    const s1Verts = s1Segs.filter((s) => Math.abs(s.x1 - s.x2) < 0.5 && Math.abs(s.y1 - s.y2) > 4);
    for (let i = 0; i < s1Verts.length; i++) {
      for (let j = i + 1; j < s1Verts.length; j++) {
        const a = s1Verts[i];
        const b = s1Verts[j];
        if (a.eid === b.eid) continue;
        const sameX = Math.abs(a.x1 - b.x1) < 2;
        const overlapY = Math.min(Math.max(a.y1, a.y2), Math.max(b.y1, b.y2)) > Math.max(Math.min(a.y1, a.y2), Math.min(b.y1, b.y2)) + 2;
        assert(!(sameX && overlapY), "Example 390px S1 vertical wire overlap: " + a.eid + " vs " + b.eid);
      }
    }
  }
  windowObj.innerWidth = 1280;

  console.log("ALL_ENGINE_CONTRACT_PROBES_PASSED");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
"""
        with tempfile.TemporaryDirectory() as tmp:
            probe_file = Path(tmp) / "probe.cjs"
            probe_file.write_text(probe_script, encoding="utf-8")
            proc = subprocess.run(
                [node_bin, str(probe_file), str(ENGINE_BUNDLE), str(EXAMPLE_HTML)],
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
