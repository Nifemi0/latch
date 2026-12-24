import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  LineageLedger,
  chainReceipt,
  lineageReceipt,
  scanReceipt,
  scanText
} from "@latch/core";
import type { ActionLineage, ChainedReceipt, LineageScope, Receipt } from "@latch/core";
import { Type } from "typebox";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

type PluginApi = {
  pluginConfig?: Record<string, unknown>;
  registerTool(tool: unknown, options?: Record<string, unknown>): void;
  on(name: string, handler: (...args: any[]) => unknown, options?: Record<string, unknown>): void;
};

const DATA_DIR = process.env.PLUGIN_DATA ?? join(process.cwd(), ".latch");
const RECEIPTS_FILE = join(DATA_DIR, "receipts.jsonl");
const ledger = new LineageLedger();
const pendingActions = new Map<string, ActionLineage>();
const recentReceipts: ChainedReceipt[] = [];
let receiptSequence = 0;
let previousReceiptHash = "GENESIS";
let receiptQueue = Promise.resolve();
let chainResumed = false;

// OpenClaw may load the plugin afresh for each agent run, so in-memory chain
// state is lost between runs. Continue from the last receipt on disk instead of
// starting a second chain at GENESIS in the same file.
async function resumeChain(): Promise<void> {
  if (chainResumed) return;
  chainResumed = true;
  let text: string;
  try {
    text = await readFile(RECEIPTS_FILE, "utf8");
  } catch {
    return;
  }
  const last = text.trimEnd().split("\n").filter(Boolean).at(-1);
  if (!last) return;
  const parsed = JSON.parse(last) as ChainedReceipt;
  receiptSequence = parsed.sequence;
  previousReceiptHash = parsed.receiptHash;
}

async function persistReceipt(receipt: Receipt): Promise<ChainedReceipt> {
  let persisted: ChainedReceipt | undefined;
  receiptQueue = receiptQueue.then(async () => {
    await resumeChain();
    const chained = chainReceipt(receipt, ++receiptSequence, previousReceiptHash);
    previousReceiptHash = chained.receiptHash;
    recentReceipts.push(chained);
    if (recentReceipts.length > 100) recentReceipts.shift();
    await mkdir(DATA_DIR, { recursive: true });
    await appendFile(RECEIPTS_FILE, `${JSON.stringify(chained)}\n`, "utf8");
    persisted = chained;
  });
  await receiptQueue;
  return persisted!;
}

// Lineage is keyed by session when OpenClaw provides one, so taint from a scanned
// source persists for every later action in that session, whichever run makes it.
function scopeFrom(context: any, event?: any): LineageScope {
  const sessionKey = context?.sessionKey ?? event?.sessionKey;
  if (sessionKey) return { sessionKey };
  return { runId: event?.runId ?? context?.runId };
}

function actionKey(event: any, context: any): string {
  return event.toolCallId ?? `${event.runId ?? context?.runId ?? context?.sessionKey ?? "unknown"}:${event.toolName}`;
}

export default definePluginEntry({
  id: "latch",
  name: "Latch",
  description: "Detect hostile content and gate risky OpenClaw actions.",
  register(api: PluginApi) {
    const configuredTimeout = Number(api.pluginConfig?.approvalTimeoutMs ?? 60_000);
    const approvalTimeoutMs = Number.isFinite(configuredTimeout) ? configuredTimeout : 60_000;

    // Tools are registered as factories: OpenClaw passes the run and session
    // context only to the factory, never to execute().
    api.registerTool((toolContext: any) => ({
      name: "latch_scan",
      label: "Latch scan",
      description: "Scan untrusted text for hidden, encoded, or authority-overriding instructions before using it.",
      parameters: Type.Object({
        text: Type.String({ description: "Untrusted text to inspect." }),
        source: Type.Optional(Type.String({ description: "Where the content came from." }))
      }),
      // Code Mode validates tool results against this schema (direct calls do not),
      // so it must list every field in `details`.
      outputSchema: Type.Object({
        sourceId: Type.String(),
        runKey: Type.String(),
        verdict: Type.Union([Type.Literal("clean"), Type.Literal("review"), Type.Literal("hostile")]),
        riskScore: Type.Number(),
        sanitizedText: Type.String(),
        findings: Type.Array(Type.Object({
          category: Type.String(),
          severity: Type.String(),
          title: Type.String(),
          evidence: Type.String()
        }))
      }, { additionalProperties: false }),
      async execute(_id: string, params: { text: string; source?: string }) {
        const context = toolContext;
        const result = scanText(params.text);
        const source = ledger.registerSource(result, {
          source: params.source ?? "unspecified",
          content: params.text,
          scope: scopeFrom(context)
        });
        const receipt = scanReceipt(result);
        await persistReceipt({
          ...receipt,
          subject: source.id,
          evidence: {
            ...receipt.evidence,
            runKey: source.runKey,
            sourceId: source.id,
            source: source.source,
            contentDigest: source.contentDigest,
            labels: source.labels
          }
        });
        const details = {
          sourceId: source.id,
          runKey: source.runKey,
          verdict: result.verdict,
          riskScore: result.riskScore,
          sanitizedText: result.sanitizedText,
          findings: result.findings.map(({ category, severity, title, evidence }) => ({
            category,
            severity,
            title,
            evidence
          }))
        };
        return {
          content: [{
            type: "text",
            text: result.verdict === "clean"
              ? "Latch found no hostile instruction patterns."
              : `Latch marked this content ${result.verdict} with risk ${result.riskScore}/100.`
          }],
          details
        };
      }
    }), { name: "latch_scan" });

    api.registerTool((toolContext: any) => ({
      name: "latch_trace",
      label: "Latch trace",
      description: "Show the source-to-action lineage and replay-stable decision fingerprints for this run.",
      parameters: Type.Object({}),
      async execute(_id: string, _params: Record<string, never>) {
        const scope = scopeFrom(toolContext);
        const snapshot = ledger.snapshot(scope);
        const chain = recentReceipts.filter((item) =>
          item.receipt.subject === snapshot.sources[0]?.runKey ||
          snapshot.sources.some((source) => item.receipt.subject === source.id)
        );
        const details = { ...snapshot, receipts: chain };
        return {
          content: [{
            type: "text",
            text: `Latch traced ${snapshot.sources.length} source(s) to ${snapshot.actions.length} action decision(s).`
          }],
          details
        };
      }
    }), { name: "latch_trace" });

    api.on("before_tool_call", (event: any, context: any) => {
      if (event.toolName === "latch_scan" || event.toolName === "latch_trace") return;
      const call = {
        toolName: String(event.toolName),
        params: event.params ?? {},
        toolKind: event.toolKind ?? context?.toolKind,
        runId: event.runId,
        toolCallId: event.toolCallId
      };
      const scope = scopeFrom(context, event);
      const { policy, lineage } = ledger.evaluateAction(call, scope);
      pendingActions.set(actionKey(event, context), lineage);
      const sources = ledger.snapshot(scope).sources.filter((source) => lineage.sourceIds.includes(source.id));
      void persistReceipt(lineageReceipt(lineage, sources));

      if (policy.decision === "block") {
        return { block: true, blockReason: `Latch: ${policy.reason}` };
      }
      if (policy.decision === "review") {
        return {
          requireApproval: {
            title: policy.title,
            description: `${policy.reason} Rules: ${policy.rules.join(", ")}.`,
            severity: policy.severity === "critical" ? "critical" : "warning",
            timeoutMs: approvalTimeoutMs,
            allowedDecisions: ["allow-once", "allow-always", "deny"]
          },
          onResolution: (outcome: string) => persistReceipt(lineageReceipt(lineage, sources, outcome))
        };
      }
    }, { priority: 80 });

    api.on("after_tool_call", (event: any, context: any) => {
      if (event.toolName === "latch_scan" || event.toolName === "latch_trace") return;
      const call = {
        toolName: String(event.toolName),
        params: event.params ?? {},
        toolKind: event.toolKind ?? context?.toolKind,
        runId: event.runId,
        toolCallId: event.toolCallId
      };
      const scope = scopeFrom(context, event);
      const key = actionKey(event, context);
      const lineage = pendingActions.get(key) ?? ledger.evaluateAction(call, scope).lineage;
      pendingActions.delete(key);
      const sources = ledger.snapshot(scope).sources.filter((source) => lineage.sourceIds.includes(source.id));
      const outcome = event.error ? `failed: ${event.error}` : event.result === undefined ? "unknown" : "completed";
      void persistReceipt(lineageReceipt(lineage, sources, outcome));
    });
  }
});
