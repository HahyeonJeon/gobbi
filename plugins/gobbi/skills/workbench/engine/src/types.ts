/**
 * Workbench Snapshot & Runtime Type Definitions.
 *
 * Shared contract between snapshot generators, the browser runtime engine,
 * and the automated Python snapshot verifier.
 */

export type CanonicalPageKind = "overview" | "topic" | "design" | "discussion" | "plan" | "results";
export type LegacyPageKind = "verification" | "issues";
export type PageKind = CanonicalPageKind | LegacyPageKind;
export type GobbiAgentType =
  | "manager"
  | "leader"
  | "developer"
  | "designer"
  | "author"
  | "reviewer"
  | "assistant"
  | "partner";

export interface AgentAttribution {
  type: GobbiAgentType;
  runtime?: string;
  model: string;
  effort: string;
  source?: string;
  verified?: boolean;
}
export type DomainKind = "coding" | "authoring" | "design";
export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";
export type StatusTone = "ok" | "wait" | "stop" | "neutral";

export type CheckStatus = "passed" | "failed" | "not run" | "inconclusive" | "stale-needs-rerun";
export type DecisionDisposition = "open" | "locked" | "accepted" | "overturned";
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
  agent?: AgentAttribution;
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

/* ── Drafting Sheet Summary Strip & Sheet Index ─────────────────────────── */

export interface SummaryStripItem {
  label: string;
  value: string | number;
  tone?: StatusTone;
  glyph?: string;
  severityLevel?: 1 | 2 | 3;
  filterKey?: string;
  filterValue?: string;
  targetLedgerId?: string;
  targetVariant?: LedgerTableSpec["variant"];
  pageId?: string;
  targetId?: string;
  note?: string;
  verificationRelated?: boolean;
}

export interface SummaryStripCluster {
  id?: string;
  label: string;
  value?: string | number;
  sublabel?: string;
  tone?: StatusTone;
  glyph?: string;
  severityLevel?: 1 | 2 | 3;
  filterKey?: string;
  filterValue?: string;
  targetLedgerId?: string;
  targetVariant?: LedgerTableSpec["variant"];
  pageId?: string;
  targetId?: string;
  verificationRelated?: boolean;
  items?: SummaryStripItem[];
}

export type SheetReadiness = "ready" | "draft" | "planned";

export interface SheetIndexIssueChip {
  id: string;
  targetId?: string;
  pageId?: string;
  severity?: "blocker" | "high" | "medium" | "low" | "info";
  title?: string;
}

export interface SheetIndexSectionRef {
  sheetNo: string;
  title: string;
  sectionId?: string;
  targetId?: string;
  issueChips?: SheetIndexIssueChip[];
}

export interface SheetIndexEntry {
  pageId: string;
  pageCode: string;
  title: string;
  readiness?: SheetReadiness;
  summary?: string;
  brandIcons?: string[];
  sections?: SheetIndexSectionRef[];
  issueChips?: SheetIndexIssueChip[];
}

export interface SheetIndexGroup {
  id?: string;
  label: string;
  entries: SheetIndexEntry[];
}

export interface SheetIndexSpec {
  indexId?: string;
  groups: SheetIndexGroup[];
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
  dashed?: boolean;
  targetId?: string;
  badge?: string;
}

export type FigureChartKind = "pipeline" | "stacked-bars" | "rate-scope" | "decision-map";

export interface FigureNodeSegment {
  label: string;
  value: number;
  ratio?: number;
  shade?: "ink" | "dark" | "mid" | "light" | "pale" | "ok" | "wait" | "stop";
}

export interface FigureNodeIssueChip {
  id: string;
  targetId?: string;
  severity?: "blocker" | "high" | "medium" | "low" | "info";
}

export interface FigureNode {
  id: string;
  label: string;
  sublabel?: string;
  agentLabel?: string;
  runtime?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetId?: string;
  brandIcon?: string;
  uiIcon?: string;
  status?: string;
  dashed?: boolean;
  level?: 1 | 2 | 3 | 4;
  chips?: string[];
  stageIndex?: number;
  barRatio?: number;
  barLabel?: string;
  segments?: FigureNodeSegment[];
  issueChips?: FigureNodeIssueChip[];
  stepBalloon?: string | number;
  cutoverPin?: string;
  kind?: "box" | "bar" | "stacked-bar" | "gauge" | "dataset" | "pill";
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

export interface FigureStepStripItem {
  num: string;
  title: string;
  guard?: string;
  branchLabel?: string;
  targetId?: string;
  stepIndex?: number;
}

export interface FigureScenario {
  id: string;
  label: string;
  steps: FigureStep[];
  stepStrip?: FigureStepStripItem[];
}

export interface FigureLegendItem {
  label: string;
  kind?: "data" | "cmd" | "meta" | "mount" | "bound" | "ok" | "wait" | "stop" | "neutral" | "issue";
  swatch?: string;
}

export interface FigureDiagramSpec {
  id: string;
  title: string;
  width: number;
  height: number;
  viewBox?: string;
  chartKind?: FigureChartKind;
  containers?: FigureContainer[];
  nodes: FigureNode[];
  edges: FigureEdge[];
  steps?: FigureStep[];
  stepStrip?: FigureStepStripItem[];
  scenarios?: FigureScenario[];
  legend?: FigureLegendItem[];
  narrowBreakPx?: number;
  targetId?: string;
}

/* ── Decision Gate Card ──────────────────────────────────────────────────── */

export interface DecisionMetric {
  label: string;
  value: string;
}

export interface DecisionCriterionRow {
  criterion: string;
  values: Record<string, string>;
  winnerOptionId?: string;
}

export interface DecisionAffectedRef {
  code: string;
  label: string;
  pageId?: string;
  targetId: string;
}

export interface SectionDecisionRef {
  code: string;
  label: string;
  status?: string;
  targetId: string;
}

export interface DecisionOption {
  optionId: string;
  id?: string;
  label: string;
  summary: string;
  brandIcon?: string;
  previewKind?: "code" | "schema" | "metrics" | "svg";
  previewCode?: string;
  previewLanguage?: CodeLanguage;
  previewMetrics?: DecisionMetric[];
  previewSvg?: string;
  optionSvg?: string;
  pros: string[];
  cons: string[];
  recommended?: boolean;
  targetId?: string;
}

export interface ParticipantStance {
  participant: string;
  role?: string;
  agent?: AgentAttribution;
  prefersOptionId?: string;
  note: string;
  provenance?: ProvenanceInfo;
}

export interface DecisionGateSpec {
  gateId: string;
  targetId: string;
  title: string;
  prompt: string;
  question?: string;
  disposition: DecisionDisposition;
  selectedOptionId?: string;
  recommendedOptionId?: string;
  rationale?: string;
  decisionSource?: string;
  criteriaMatrix?: DecisionCriterionRow[];
  affectedRefs?: DecisionAffectedRef[];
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
  milestoneId?: string;
  title: string;
  owner?: string;
  agent?: AgentAttribution;
  domain?: DomainKind;
  brandIcon?: string;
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
  milestones?: MilestoneSpec[];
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
  brandIcon?: string;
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
  agent?: AgentAttribution;
  provenance?: ProvenanceInfo;
  tags?: string[];
  fields?: Record<string, string | number>;
}

export interface LedgerTableSpec {
  ledgerId: string;
  targetId?: string;
  title: string;
  variant: "verification" | "decisions" | "risks" | "outputs" | "coverage" | "reviews" | "issues";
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
  brandIcon?: string;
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
  agent?: AgentAttribution;
  scope: string;
  brandIcon?: string;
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

/* ── Codebase Structure (Module → Public Class/Interface → Public Methods) ─ */

export type CodebaseSymbolKind =
  | "class"
  | "interface"
  | "protocol"
  | "struct"
  | "enum"
  | "module"
  | "function"
  | "type";

export interface CodebaseMethodSpec {
  name: string;
  signature: string;
  kind?: string;
  visibility?: "public" | "protected";
  summary?: string;
  targetId?: string;
  anchor?: string;
}

export interface CodebaseSymbolSpec {
  id: string;
  name: string;
  kind: CodebaseSymbolKind;
  visibility?: "public" | "internal";
  extends?: string;
  implements?: string[];
  dependsOn?: string[];
  status?: string;
  summary: string;
  anchor: string;
  targetId?: string;
  methods: CodebaseMethodSpec[];
}

export interface CodebaseModuleSpec {
  id: string;
  name: string;
  path: string;
  layer?: string;
  language?: string;
  brandIcon?: string;
  summary?: string;
  dependsOn?: string[];
  targetId?: string;
  symbols: CodebaseSymbolSpec[];
}

export interface CodebaseStructureSpec {
  id: string;
  title: string;
  caption?: string;
  summary?: string;
  targetId?: string;
  modules: CodebaseModuleSpec[];
}

/* ── Page Sections & Page Structure ──────────────────────────────────────── */

export interface PageSectionBase {
  id: string;
  title: string;
  sheetNo?: string;
  caption?: string;
  summaryStrip?: SummaryStripCluster[];
  decisionRefs?: SectionDecisionRef[];
  targetId?: string;
}

export type PageSection =
  | (PageSectionBase & { kind: "overview-summary" })
  | (PageSectionBase & { kind: "sheet-index"; index?: SheetIndexSpec; groups?: SheetIndexGroup[] })
  | (PageSectionBase & { kind: "figure"; diagram: FigureDiagramSpec })
  | (PageSectionBase & { kind: "decision-gate"; gate: DecisionGateSpec })
  | (PageSectionBase & { kind: "parity"; parity: ParityPanelSpec })
  | (PageSectionBase & { kind: "specimen-grid"; grid: SpecimenGridSpec })
  | (PageSectionBase & { kind: "task-graph"; graph: TaskGraphSpec })
  | (PageSectionBase & { kind: "ledger"; ledger: LedgerTableSpec })
  | (PageSectionBase & { kind: "ontology-table"; rows: OntologyRowSpec[] })
  | (PageSectionBase & { kind: "review-verdicts"; subjectCommit?: string; verdicts: ReviewVerdictSpec[] })
  | (PageSectionBase & { kind: "prose"; blocks: ProseBlockSpec[] })
  | (PageSectionBase & { kind: "codebase-structure"; codebaseStructure: CodebaseStructureSpec });

export type SectionKind = PageSection["kind"];
export type SectionBlock = PageSection;

export interface PageData {
  pageId: string;
  kind: PageKind;
  title: string;
  pageCode?: string;
  status?: string;
  summaryStrip?: SummaryStripCluster[];
  navLabel?: string;
  group?: string;
  topicTitle?: string;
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
  kind: "page" | "target" | "decision" | "task" | "check" | "issue" | "output" | "risk";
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
