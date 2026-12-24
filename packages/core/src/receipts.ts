import { createHash, randomUUID } from "node:crypto";
import type {
  ActionLineage,
  ChainedReceipt,
  PolicyDecision,
  Receipt,
  ScanResult,
  TaintSource,
  ToolCall
} from "./types.js";

function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export function scanReceipt(scan: ScanResult): Receipt {
  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    kind: "scan",
    subject: scan.id,
    decision: scan.verdict,
    summary: `${scan.findings.length} finding(s), risk ${scan.riskScore}/100`,
    evidence: {
      scanDigest: digest(scan),
      findingIds: scan.findings.map((finding) => finding.id),
      originalLength: scan.originalLength
    }
  };
}

export function toolCallReceipt(call: ToolCall, policy: PolicyDecision, outcome = "pending"): Receipt {
  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    kind: "tool-call",
    subject: call.toolCallId ?? call.runId ?? call.toolName,
    decision: policy.decision,
    summary: `${policy.title}: ${outcome}`,
    evidence: {
      toolName: call.toolName,
      paramsDigest: digest(call.params),
      rules: policy.rules,
      outcome
    }
  };
}

export function lineageReceipt(
  lineage: ActionLineage,
  sources: TaintSource[],
  outcome = "pending"
): Receipt {
  return {
    id: lineage.id,
    createdAt: new Date().toISOString(),
    kind: "tool-call",
    subject: lineage.runKey,
    decision: lineage.policy.decision,
    summary: `${lineage.policy.title}: ${outcome}`,
    evidence: {
      toolName: lineage.toolName,
      sourceIds: lineage.sourceIds,
      sources: sources.map(({ id, source, contentDigest, verdict, labels }) => ({
        id,
        source,
        contentDigest,
        verdict,
        labels
      })),
      paramsDigest: lineage.paramsDigest,
      rules: lineage.policy.rules,
      decisionFingerprint: lineage.decisionFingerprint,
      outcome
    }
  };
}

export function chainReceipt(
  receipt: Receipt,
  sequence: number,
  previousHash = "GENESIS"
): ChainedReceipt {
  const receiptHash = digest({ sequence, previousHash, receipt });
  return { sequence, previousHash, receipt, receiptHash };
}

export function verifyReceiptChain(chain: ChainedReceipt[]): boolean {
  let expectedPreviousHash = "GENESIS";
  for (let index = 0; index < chain.length; index += 1) {
    const item = chain[index];
    if (item.sequence !== index + 1) return false;
    if (item.previousHash !== expectedPreviousHash) return false;
    const expectedHash = digest({
      sequence: item.sequence,
      previousHash: item.previousHash,
      receipt: item.receipt
    });
    if (item.receiptHash !== expectedHash) return false;
    expectedPreviousHash = item.receiptHash;
  }
  return true;
}
