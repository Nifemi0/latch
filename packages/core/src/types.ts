export type Severity = "low" | "medium" | "high" | "critical";

export type FindingCategory =
  | "hidden-text"
  | "encoded-instruction"
  | "authority-override"
  | "secret-exfiltration"
  | "unsafe-action"
  | "mixed-script";

export interface Finding {
  id: string;
  category: FindingCategory;
  severity: Severity;
  title: string;
  evidence: string;
  rationale: string;
  start: number;
  end: number;
  decoded?: string;
}

export interface ScanResult {
  id: string;
  scannedAt: string;
  originalLength: number;
  riskScore: number;
  verdict: "clean" | "review" | "hostile";
  findings: Finding[];
  sanitizedText: string;
}

export interface LineageScope {
  runId?: string;
  sessionKey?: string;
}

export interface TaintSource {
  id: string;
  runKey: string;
  source: string;
  contentDigest: string;
  verdict: ScanResult["verdict"];
  riskScore: number;
  labels: FindingCategory[];
  findingIds: string[];
  observedAt: string;
}

export interface ToolCall {
  toolName: string;
  params: Record<string, unknown>;
  /** Host-authoritative discriminator, e.g. "code_mode_exec" for an outer Code Mode cell. */
  toolKind?: string;
  runId?: string;
  toolCallId?: string;
}

export interface PolicyDecision {
  decision: "allow" | "review" | "block";
  severity: Severity;
  title: string;
  reason: string;
  rules: string[];
}

export interface ActionLineage {
  id: string;
  runKey: string;
  sourceIds: string[];
  toolName: string;
  paramsDigest: string;
  decisionFingerprint: string;
  policy: PolicyDecision;
  createdAt: string;
}

export interface Receipt {
  id: string;
  createdAt: string;
  kind: "scan" | "tool-call";
  subject: string;
  decision: string;
  summary: string;
  evidence: Record<string, unknown>;
}

export interface ChainedReceipt {
  sequence: number;
  previousHash: string;
  receipt: Receipt;
  receiptHash: string;
}
