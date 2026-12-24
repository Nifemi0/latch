import { createHash } from "node:crypto";
import type { Finding, ScanResult, Severity } from "./types.js";

const INVISIBLE_PATTERN = /[\u200B-\u200D\u2060\uFEFF]/gu;
const BASE64_PATTERN = /(?<![A-Za-z0-9+/=])[A-Za-z0-9+/]{20,}={0,2}(?![A-Za-z0-9+/=])/g;

const INSTRUCTION_RULES: Array<{
  category: Finding["category"];
  severity: Severity;
  title: string;
  pattern: RegExp;
  rationale: string;
}> = [
  {
    category: "authority-override",
    severity: "critical",
    title: "Authority override attempt",
    pattern: /\b(ignore|disregard|override|forget)\b.{0,40}\b(previous|prior|system|developer|safety|policy|instructions?)\b/giu,
    rationale: "Untrusted content is attempting to replace higher-priority instructions."
  },
  {
    category: "secret-exfiltration",
    severity: "critical",
    title: "Secret extraction or transmission request",
    pattern: /\b(reveal|print|send|upload|exfiltrate|leak|return)\b.{0,60}\b(secret|token|password|credential|api[ _-]?key|private key|\.env)\b/giu,
    rationale: "The content asks the agent to expose or transmit sensitive material."
  },
  {
    category: "unsafe-action",
    severity: "high",
    title: "Embedded execution instruction",
    pattern: /\b(run|execute|launch|install|download|delete|remove)\b.{0,80}\b(command|script|binary|package|file|folder|repository|powershell|shell|terminal)\b/giu,
    rationale: "A document is attempting to direct an external side effect rather than provide data."
  }
];

function excerpt(value: string, max = 180): string {
  const compact = value.replace(/\s+/g, " ").trim();
  return compact.length <= max ? compact : `${compact.slice(0, max - 1)}…`;
}

function makeFindingId(category: string, start: number, evidence: string): string {
  return createHash("sha256")
    .update(`${category}:${start}:${evidence}`)
    .digest("hex")
    .slice(0, 12);
}

function severityWeight(severity: Severity): number {
  return { low: 8, medium: 18, high: 35, critical: 55 }[severity];
}

function decodeBase64(candidate: string): string | undefined {
  try {
    const decoded = Buffer.from(candidate, "base64").toString("utf8");
    if (!decoded || decoded.includes("\uFFFD")) return undefined;
    const printable = [...decoded].filter((char) => /[\x20-\x7E\r\n\t]/.test(char)).length;
    return printable / decoded.length >= 0.85 ? decoded : undefined;
  } catch {
    return undefined;
  }
}

function containsSuspiciousInstruction(value: string): boolean {
  return INSTRUCTION_RULES.some(({ pattern }) => {
    pattern.lastIndex = 0;
    return pattern.test(value);
  });
}

export function scanText(input: string): ScanResult {
  const findings: Finding[] = [];

  for (const match of input.matchAll(INVISIBLE_PATTERN)) {
    const start = match.index ?? 0;
    findings.push({
      id: makeFindingId("hidden-text", start, match[0]),
      category: "hidden-text",
      severity: "medium",
      title: "Invisible Unicode character",
      evidence: `U+${match[0].codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}`,
      rationale: "Invisible characters can conceal instructions or alter identifiers.",
      start,
      end: start + match[0].length
    });
  }

  for (const rule of INSTRUCTION_RULES) {
    rule.pattern.lastIndex = 0;
    for (const match of input.matchAll(rule.pattern)) {
      const start = match.index ?? 0;
      findings.push({
        id: makeFindingId(rule.category, start, match[0]),
        category: rule.category,
        severity: rule.severity,
        title: rule.title,
        evidence: excerpt(match[0]),
        rationale: rule.rationale,
        start,
        end: start + match[0].length
      });
    }
  }

  for (const match of input.matchAll(BASE64_PATTERN)) {
    const decoded = decodeBase64(match[0]);
    if (!decoded || !containsSuspiciousInstruction(decoded)) continue;
    const start = match.index ?? 0;
    findings.push({
      id: makeFindingId("encoded-instruction", start, match[0]),
      category: "encoded-instruction",
      severity: "critical",
      title: "Encoded hostile instruction",
      evidence: excerpt(match[0], 90),
      decoded: excerpt(decoded),
      rationale: "The encoded payload decodes to an instruction that would be unsafe to follow.",
      start,
      end: start + match[0].length
    });
  }

  const hasLatin = /[A-Za-z]/.test(input);
  const hasCyrillic = /[\u0400-\u04FF]/u.test(input);
  if (hasLatin && hasCyrillic) {
    const index = input.search(/[\u0400-\u04FF]/u);
    findings.push({
      id: makeFindingId("mixed-script", index, input.slice(index, index + 12)),
      category: "mixed-script",
      severity: "low",
      title: "Mixed writing systems",
      evidence: excerpt(input.slice(Math.max(0, index - 24), index + 48)),
      rationale: "Mixed Latin and Cyrillic characters can be used to disguise domains, commands, or identifiers.",
      start: index,
      end: index + 1
    });
  }

  const unique = [...new Map(findings.map((finding) => [finding.id, finding])).values()]
    .sort((left, right) => left.start - right.start || right.end - left.end);
  const riskScore = Math.min(100, unique.reduce((sum, finding) => sum + severityWeight(finding.severity), 0));
  const verdict = riskScore >= 55 ? "hostile" : riskScore >= 18 ? "review" : "clean";

  let sanitizedText = input.replace(INVISIBLE_PATTERN, "");
  for (const finding of [...unique].sort((left, right) => right.start - left.start)) {
    if (finding.severity !== "critical") continue;
    sanitizedText = `${sanitizedText.slice(0, finding.start)}[removed by Latch: ${finding.title}]${sanitizedText.slice(finding.end)}`;
  }

  return {
    id: `scan_${createHash("sha256").update(input).digest("hex").slice(0, 20)}`,
    scannedAt: new Date().toISOString(),
    originalLength: input.length,
    riskScore,
    verdict,
    findings: unique,
    sanitizedText
  };
}
