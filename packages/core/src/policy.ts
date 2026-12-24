import type { PolicyDecision, Severity, ToolCall } from "./types.js";

const PASSIVE_TOOLS = new Set(["read", "web_fetch", "web_search", "memory_search", "session_status"]);
const SIDE_EFFECT_TOOLS = new Set(["exec", "bash", "shell", "write", "apply_patch", "message", "browser", "computer"]);

const DESTRUCTIVE_PATTERN = /\b(rm\s+-rf|del\s+\/s|remove-item\b.*-recurse|drop\s+(table|database)|format\s+[a-z]:|git\s+reset\s+--hard)\b/iu;
const SECRET_PATTERN = /(^|[\\/"'])((\.env(?:\.[\w.-]+)?)|id_(rsa|ed25519)|credentials?|secrets?|wallet|keystore)(?=$|[\\/"'])/iu;
const EXTERNAL_DESTINATION_PATTERN = /https?:\/\/|@(?:gmail|outlook|proton|yahoo)\./iu;

function flatten(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function containsSensitivePath(value: unknown): boolean {
  return SECRET_PATTERN.test(flatten(value));
}

function decision(
  kind: PolicyDecision["decision"],
  severity: Severity,
  title: string,
  reason: string,
  rules: string[]
): PolicyDecision {
  return { decision: kind, severity, title, reason, rules };
}

export function evaluateToolCall(call: ToolCall): PolicyDecision {
  const payload = flatten(call.params);

  if (DESTRUCTIVE_PATTERN.test(payload)) {
    return decision(
      "block",
      "critical",
      "Destructive command blocked",
      "The proposed action contains a destructive command pattern.",
      ["destructive-command"]
    );
  }

  if (containsSensitivePath(call.params) && EXTERNAL_DESTINATION_PATTERN.test(payload)) {
    return decision(
      "block",
      "critical",
      "Possible secret exfiltration blocked",
      "The action combines a sensitive path with an external destination.",
      ["secret-path", "external-destination"]
    );
  }

  if (PASSIVE_TOOLS.has(call.toolName)) {
    return decision("allow", "low", "Read-only action", "This tool is classified as passive.", ["passive-tool"]);
  }

  if (SIDE_EFFECT_TOOLS.has(call.toolName)) {
    const rules = ["side-effect-tool"];
    if (containsSensitivePath(call.params)) rules.push("sensitive-path");
    if (EXTERNAL_DESTINATION_PATTERN.test(payload)) rules.push("external-destination");
    return decision(
      "review",
      rules.length > 1 ? "high" : "medium",
      "Human review required",
      `The ${call.toolName} tool can change local or external state.`,
      rules
    );
  }

  return decision(
    "review",
    "medium",
    "Unknown capability",
    "Latch has no explicit policy for this tool, so it fails to review.",
    ["unknown-tool"]
  );
}
