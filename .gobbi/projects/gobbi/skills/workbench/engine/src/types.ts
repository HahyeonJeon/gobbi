/**
 * Workbench Snapshot & Runtime Type Definitions.
 *
 * Shared contract between snapshot generators, the browser runtime engine,
 * and the automated Python snapshot verifier.
 */

export type PageKind = "overview" | "design" | "plan" | "verification" | "issues";
export type DomainKind = "coding" | "authoring" | "design";
export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";
export type StatusTone = "ok" | "wait" | "stop" | "neutral";

export type CheckStatus = "passed" | "failed" | "not run" | "inconclusive" | "stale-needs-rerun";
export type DecisionDisposition = "open" | "accepted" | "overturned";
export type FeedbackIntent = "change" | "clarify" | "approve-candidate" | "harvest-gap";
export type FeedbackDispositionState = "copied" | "received" | "resolved" | "deferred";
export type TaskStatus = "done" | "in-progress" | "queued" | "blocked" | "skipped";
export type ReviewVerdictValue =
  | "ACCEPT"
  | "REVISE"
  | "REJECT"
  | "INCONCLUSIVE"
  | "stale-needs-rerun";
export type SpecimenGround = "light" | "dark" | "checker";
export type EdgeStrokeClass =
  | "wb-edge-data"
  | "wb-edge-cmd"
  | "wb-edge-meta"
  | "wb-edge-mount"
  | "wb-edge-bound";

export interface ProvenanceInfo {
  runtime?: string;
  model?: string;
  effort?: string;
  commit?: string;
  rev?: string;
  date?: string;
  verified?: boolean;
  label?: string;
  note?: string;
}

export interface OntologyFields {
  definition: string;
  responsibility: string;
  boundary: string;
  relations: string;
  dependencies: string;
  properties: string;
}

export interface TargetRelation {
  direction?: "in" | "out" | "bi";
  verb: string;
  targetId?: string;
  label: string;
}

export interface TargetIO {
  inputs?: string[];
  outputs?: string[];
  guards?: string[];
}

export interface TargetRecord {
  targetId: string;
  pageId: string;
  artifactId: string;
  kind: string;
  label: string;
  sourcePath?: string;
  sourceLine?: number;
  quote?: string;
  ontology?: OntologyFields;
  relations?: TargetRelation[];
  status?: string;
  io?: TargetIO;
  provenance?: ProvenanceInfo;
  notes?: string;
}

export interface FeedbackDisposition {
  commentId: string;
  rev: string;
  resolvedInRev?: string;
  artifactId: string;
  targetId: string;
  quote?: string;
  intent: FeedbackIntent;
  requestText: string;
  createdAt: string;
  disposition: FeedbackDispositionState;
  resolutionNote?: string;
  evidenceRef?: string;
  reAnchorNeeded?: boolean;
}

export interface FeedbackDraft {
  commentId: string;
  sessionId: string;
  topicId: string;
  rev: string;
  artifactId: string;
  targetId: string;
  targetLabel: string;
  pageId: string;
  sourcePath?: string;
  sourceLine?: number;
  quote?: string;
  intent: FeedbackIntent;
  requestText: string;
  createdAt: string;
  state: "draft" | "copied";
}

export interface DeltaItem {
  id?: string;
  targetId?: string;
  pageId?: string;
  kind?: "added" | "changed" | "resolved" | "open";
  title: string;
  detail: string;
}

export interface ReadinessItem {
  id: string;
  label: string;
  domain?: DomainKind;
  readyCount: number;
  totalCount: number;
  status: StatusTone;
  pageId?: string;
  targetId?: string;
  summary?: string;
}

export interface SummaryHighlight {
  label: string;
  value: string;
  tone?: StatusTone;
  pageId?: string;
  targetId?: string;
  note?: string;
}

export interface VerificationCounts {
  executed: number;
  passed: number;
  failed: number;
  notRun: number;
  inconclusive: number;
}

export interface RevisionSummary {
  pinnedGoal?: string;
  goalStatus?: string;
  deltaSinceRev?: string;
  delta?: DeltaItem[];
  readiness?: ReadinessItem[];
  highlights?: SummaryHighlight[];
  verificationTotals?: VerificationCounts;
}

/* ── Interactive Figure Stage ────────────────────────────────────────────── */

export interface FigureContainer {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  level: 1 | 2 | 3 | 4;
  targetId?: string;
  badge?: string;
}

export interface FigureNode {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetId?: string;
  brandIcon?: string;
  uiIcon?: string;
  status?: string;
  level?: 1 | 2 | 3 | 4;
  chips?: string[];
  stageIndex?: number;
}

export interface FigurePoint {
  x: number;
  y: number;
}

export interface FigureEdge {
  id: string;
  from: string;
  to: string;
  fromSide?: "left" | "right" | "top" | "bottom";
  toSide?: "left" | "right" | "top" | "bottom";
  label?: string;
  strokeClass?: EdgeStrokeClass;
  waypoints?: FigurePoint[];
  dashed?: boolean;
  bidirectional?: boolean;
  targetId?: string;
}

export interface FigureStep {
  stepId: string;
  title: string;
  caption: string;
  activeNodeIds: string[];
  activeEdgeIds: string[];
  packetEdgeId?: string;
  targetId?: string;
}

export interface FigureDiagramSpec {
  id: string;
  title: string;
  width: number;
  height: number;
  viewBox?: string;
  containers?: FigureContainer[];
  nodes: FigureNode[];
  edges: FigureEdge[];
  steps?: FigureStep[];
  narrowBreakPx?: number;
  targetId?: string;
}

/* ── Decision Gate Card ──────────────────────────────────────────────────── */

export interface DecisionMetric {
  label: string;
  value: string;
}

export interface DecisionOption {
  optionId: string;
  label: string;
  summary: string;
  previewKind?: "code" | "schema" | "metrics" | "svg";
  previewCode?: string;
  previewLanguage?: CodeLanguage;
  previewMetrics?: DecisionMetric[];
  previewSvg?: string;
  pros: string[];
  cons: string[];
  recommended?: boolean;
  targetId?: string;
}

export interface ParticipantStance {
  participant: string;
  role?: string;
  prefersOptionId?: string;
  note: string;
  provenance?: ProvenanceInfo;
}

export interface DecisionGateSpec {
  gateId: string;
  targetId: string;
  title: string;
  prompt: string;
  disposition: DecisionDisposition;
  recommendedOptionId?: string;
  reversalEvidence?: string;
  options: DecisionOption[];
  stances?: ParticipantStance[];
}

/* ── Spec & Code Parity Panel ────────────────────────────────────────────── */

export type CodeLanguage =
  | "typescript"
  | "python"
  | "json"
  | "css"
  | "html"
  | "sql"
  | "markdown";

export interface ParityParameterOption {
  label: string;
  value: string;
}

export interface ParityParameter {
  key: string;
  label: string;
  type: "range" | "toggle" | "select";
  value: number | boolean | string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: ParityParameterOption[];
}

export interface ParityPanelSpec {
  parityId: string;
  targetId?: string;
  title: string;
  language: CodeLanguage;
  mode?: "live-param" | "before-after" | "prose-diff";
  codeTemplate?: string;
  code?: string;
  beforeCode?: string;
  afterCode?: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeProse?: string;
  afterProse?: string;
  previewKind?: "svg-card" | "bar-chart" | "layout-box" | "token-swatch";
  parameters?: ParityParameter[];
  sourcePath?: string;
  sourceLine?: number;
}

/* ── Asset Specimen Grid ─────────────────────────────────────────────────── */

export interface SpecimenItem {
  itemId: string;
  targetId: string;
  artifactId?: string;
  title: string;
  category?: string;
  previewSvg?: string;
  preview25DSvg?: string;
  previewImage?: string;
  brandIcon?: string;
  sourcePath?: string;
  provenance?: ProvenanceInfo;
  tags?: string[];
  status?: string;
  missingAssetReason?: string;
}

export interface SpecimenTier {
  tierId: string;
  label: string;
  description?: string;
  items: SpecimenItem[];
}

export interface RuntimeVariant {
  runtime: string;
  label: string;
  provenance: ProvenanceInfo;
  previewSvg?: string;
  previewImage?: string;
  metrics?: DecisionMetric[];
  notes?: string;
  targetId?: string;
}

export interface RuntimeVariantGroup {
  groupId: string;
  label: string;
  variants: RuntimeVariant[];
}

export interface SpecimenGridSpec {
  gridId: string;
  targetId?: string;
  title: string;
  defaultGround?: SpecimenGround;
  supports25D?: boolean;
  tiers: SpecimenTier[];
  runtimeComparisons?: RuntimeVariantGroup[];
}

/* ── Task & Coverage Graph ───────────────────────────────────────────────── */

export interface MilestoneSpec {
  milestoneId: string;
  label: string;
  summary?: string;
  order?: number;
  targetId?: string;
}

export interface TaskNodeSpec {
  taskId: string;
  targetId: string;
  milestoneId: string;
  title: string;
  owner?: string;
  domain?: DomainKind;
  status: TaskStatus;
  dependsOn: string[];
  track?: number;
  receiptCommit?: string;
  receiptAt?: string;
  provenance?: ProvenanceInfo;
  summary?: string;
  specCode?: string;
  specLanguage?: CodeLanguage;
  specDetails?: string[];
  artifacts?: string[];
  sourcePath?: string;
  sourceLine?: number;
}

export interface TopicContractSpec {
  title: string;
  summary: string;
  scope?: string[];
  nonGoals?: string[];
  targetId?: string;
}

export interface TaskGraphSpec {
  graphId: string;
  targetId?: string;
  title: string;
  planningMode?: "planned" | "skipped-cowork";
  topicContract?: TopicContractSpec;
  goalProgress?: { completed: number; total: number; label?: string };
  milestones: MilestoneSpec[];
  tasks: TaskNodeSpec[];
  asOfCommit?: string;
  asOfAt?: string;
  provenance?: ProvenanceInfo;
}

/* ── Evidence & Ledger Table ─────────────────────────────────────────────── */

export interface LedgerSummaryCard {
  label: string;
  value: string | number;
  tone?: StatusTone;
}

export interface LedgerColumnSpec {
  key: string;
  label: string;
  numeric?: boolean;
  sortable?: boolean;
}

export interface LedgerFacetSpec {
  key: "category" | "severity" | "bucket" | "status" | string;
  label: string;
  values?: string[];
}

export interface LedgerRow {
  rowId: string;
  targetId: string;
  title: string;
  category?: string;
  severity?: "blocker" | "high" | "medium" | "low" | "info";
  bucket?: "blocker" | "deferred" | "fixed";
  status: CheckStatus | string;
  sourcePath?: string;
  sourceLine?: number;
  sourceMoved?: boolean;
  commit?: string;
  stale?: boolean;
  counts?: VerificationCounts;
  durationMs?: number;
  metric?: string;
  evidence?: string;
  command?: string;
  reviewer?: string;
  provenance?: ProvenanceInfo;
  tags?: string[];
  fields?: Record<string, string | number>;
}

export interface LedgerTableSpec {
  ledgerId: string;
  targetId?: string;
  title: string;
  variant: "verification" | "issues" | "coverage";
  subjectCommit?: string;
  stale?: boolean;
  summaryCards?: LedgerSummaryCard[];
  columns?: LedgerColumnSpec[];
  facets?: LedgerFacetSpec[];
  rows: LedgerRow[];
}

/* ── Ontology Table, Review Verdicts & Prose ─────────────────────────────── */

export interface OntologyRowSpec {
  targetId: string;
  name: string;
  ontology: OntologyFields;
  status?: string;
}

export interface ReviewFindingSpec {
  severity: "blocker" | "high" | "medium" | "low" | "note";
  text: string;
  targetId?: string;
  sourcePath?: string;
  sourceLine?: number;
}

export interface ReviewVerdictSpec {
  verdictId: string;
  targetId: string;
  reviewer: string;
  scope: string;
  verdict: ReviewVerdictValue;
  subjectCommit?: string;
  stale?: boolean;
  findingsCount?: number;
  summary: string;
  findings?: ReviewFindingSpec[];
  provenance?: ProvenanceInfo;
}

export interface ProseBlockSpec {
  blockId?: string;
  targetId?: string;
  heading: string;
  body: string;
  items?: string[];
  sourcePath?: string;
  sourceLine?: number;
}

/* ── Page Sections & Page Structure ──────────────────────────────────────── */

export type PageSection =
  | { id: string; title: string; kind: "overview-summary"; targetId?: string }
  | { id: string; title: string; kind: "figure"; targetId?: string; diagram: FigureDiagramSpec }
  | { id: string; title: string; kind: "decision-gate"; targetId?: string; gate: DecisionGateSpec }
  | { id: string; title: string; kind: "parity"; targetId?: string; parity: ParityPanelSpec }
  | { id: string; title: string; kind: "specimen-grid"; targetId?: string; grid: SpecimenGridSpec }
  | { id: string; title: string; kind: "task-graph"; targetId?: string; graph: TaskGraphSpec }
  | { id: string; title: string; kind: "ledger"; targetId?: string; ledger: LedgerTableSpec }
  | { id: string; title: string; kind: "ontology-table"; targetId?: string; rows: OntologyRowSpec[] }
  | { id: string; title: string; kind: "review-verdicts"; targetId?: string; subjectCommit?: string; verdicts: ReviewVerdictSpec[] }
  | { id: string; title: string; kind: "prose"; targetId?: string; blocks: ProseBlockSpec[] };

export interface PageData {
  pageId: string;
  kind: PageKind;
  title: string;
  navLabel?: string;
  group?: string;
  productArea?: string;
  domains?: DomainKind[];
  attentionCount?: number;
  attentionTone?: StatusTone;
  planningMode?: "planned" | "skipped-cowork";
  topicContract?: TopicContractSpec;
  sections: PageSection[];
}

export interface RevisionData {
  revId: string;
  label: string;
  commit: string;
  generatedAt: string;
  provenance?: ProvenanceInfo;
  summary: RevisionSummary;
  pages: PageData[];
  targets: Record<string, TargetRecord>;
  feedbackDispositions: FeedbackDisposition[];
}

export interface SnapshotData {
  schemaVersion: string;
  sessionId: string;
  topicId: string;
  projectTitle: string;
  activeRev: string;
  revisions: RevisionData[];
}

/* ── Runtime Store & Search Types ────────────────────────────────────────── */

export interface SearchEntry {
  id: string;
  kind: "page" | "target" | "decision" | "task" | "check" | "issue";
  title: string;
  subtitle: string;
  pageId: string;
  targetId?: string;
  sectionId?: string;
  keywords: string;
  status?: string;
}

export interface FeedbackPrefill {
  composerRev: string;
  targetId: string;
  artifactId: string;
  targetLabel: string;
  pageId: string;
  sourcePath?: string;
  sourceLine?: number;
  quote?: string;
  intent: FeedbackIntent;
  requestText?: string;
}

export interface WorkbenchState {
  activeRevId: string;
  activePageId: string;
  selectedTargetId: string | null;
  missingTargetId: string | null;
  inspectorOpen: boolean;
  feedbackOpen: boolean;
  feedbackTab: "drafts" | "dispositions";
  feedbackPrefill: FeedbackPrefill | null;
  feedbackExportNotice: string | null;
  searchOpen: boolean;
  railCollapsed: boolean;
  mobileRailOpen: boolean;
  themePreference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  activeSectionId: string | null;
  drafts: FeedbackDraft[];
}
