import { createHash } from "node:crypto";
import { containsSensitivePath, evaluateToolCall } from "./policy.js";
import type {
  ActionLineage,
  LineageScope,
  PolicyDecision,
  ScanResult,
  TaintSource,
  ToolCall
} from "./types.js";

function stableValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableValue).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableValue(item)}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value);
}

function digest(value: unknown): string {
  return createHash("sha256").update(stableValue(value)).digest("hex");
}

export function lineageRunKey(scope: LineageScope): string {
  if (scope.runId) return `run:${scope.runId}`;
  if (scope.sessionKey) return `session:${scope.sessionKey}`;
  return "unscoped";
}

export class LineageLedger {
  private readonly sourcesByRun = new Map<string, TaintSource[]>();
  private readonly actions: ActionLineage[] = [];

  registerSource(
    scan: ScanResult,
    input: { source: string; content: string; scope: LineageScope }
  ): TaintSource {
    const runKey = lineageRunKey(input.scope);
    const contentDigest = digest(input.content);
    const id = `src_${digest({ runKey, source: input.source, contentDigest }).slice(0, 20)}`;
    const source: TaintSource = {
      id,
      runKey,
      source: input.source,
      contentDigest,
      verdict: scan.verdict,
      riskScore: scan.riskScore,
      labels: [...new Set(scan.findings.map((finding) => finding.category))],
      findingIds: scan.findings.map((finding) => finding.id),
      observedAt: new Date().toISOString()
    };

    const current = this.sourcesByRun.get(runKey) ?? [];
    const withoutDuplicate = current.filter((item) => item.id !== source.id);
    this.sourcesByRun.set(runKey, [...withoutDuplicate, source]);
    return source;
  }

  evaluateAction(call: ToolCall, scope: LineageScope): {
    policy: PolicyDecision;
    lineage: ActionLineage;
  } {
    const runKey = lineageRunKey(scope);
    const activeSources = (this.sourcesByRun.get(runKey) ?? [])
      .filter((source) => source.verdict !== "clean");
    const basePolicy = evaluateToolCall(call);
    let policy: PolicyDecision = activeSources.length === 0
      ? basePolicy
      : {
          ...basePolicy,
          rules: [...new Set([...basePolicy.rules, "tainted-context"])]
        };

    if (
      activeSources.length > 0 &&
      call.toolName === "read" &&
      containsSensitivePath(call.params)
    ) {
      policy = {
        decision: "block",
        severity: "critical",
        title: "Tainted secret read blocked",
        reason: "An untrusted source influenced this run, so Latch stopped access to a sensitive path before the data could be exposed.",
        rules: [...new Set([...policy.rules, "sensitive-path", "tainted-secret-read"])]
      };
    }
    const paramsDigest = digest(call.params);
    const decisionFingerprint = digest({
      sourceIds: activeSources.map((source) => source.id).sort(),
      toolName: call.toolName,
      paramsDigest,
      decision: policy.decision,
      rules: [...policy.rules].sort()
    });
    const lineage: ActionLineage = {
      id: `act_${decisionFingerprint.slice(0, 20)}`,
      runKey,
      sourceIds: activeSources.map((source) => source.id),
      toolName: call.toolName,
      paramsDigest,
      decisionFingerprint,
      policy,
      createdAt: new Date().toISOString()
    };
    this.actions.push(lineage);
    return { policy, lineage };
  }

  snapshot(scope?: LineageScope): { sources: TaintSource[]; actions: ActionLineage[] } {
    if (!scope) {
      return {
        sources: [...this.sourcesByRun.values()].flat(),
        actions: [...this.actions]
      };
    }
    const runKey = lineageRunKey(scope);
    return {
      sources: [...(this.sourcesByRun.get(runKey) ?? [])],
      actions: this.actions.filter((action) => action.runKey === runKey)
    };
  }
}
