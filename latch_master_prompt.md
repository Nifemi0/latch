# Latch — Master Build Prompt

## Context

**Latch** is an influence-lineage and selective-containment plugin for people who let OpenClaw act on untrusted work content.

Built for the **OpenClaw Challenge: Round 2** (DEV Community × OpenClaw, December 16–23, 2026). The main entry targets **Workshop Wonders**. The separate NVIDIA North Pole Security award is conditional on eligibility and a demonstrated OpenShell integration.

> **“Every agent action proves where it came from.”**

## The problem

Agents routinely turn emails, tickets, documents, and webpages into tool calls. Existing approval prompts show the final action but lose the causal chain: an operator cannot tell which untrusted sentence influenced it. Blocking an entire workflow is safe but destroys the productivity the agent was meant to provide.

## What we ship

1. **Influence Lineage** — Latch assigns deterministic identities to untrusted sources, follows them through an OpenClaw run, and records which sources were active when each tool action was proposed. Receipts contain source and parameter digests plus a replay-stable decision fingerprint.
2. **Selective Containment** — Latch allows harmless work to continue, asks for approval on side effects, and blocks destructive commands or probable secret exfiltration. Replaying the same source and action must reproduce the same decision fingerprint.

## Why this wins

- OpenClaw requires a meaningful integration or workflow. Latch uses native plugin tools plus `before_tool_call` and `after_tool_call` hooks inside the live agent loop.
- Workshop Wonders rewards complex workplace automation and productivity gains. Latch preserves the useful part of a workflow instead of shutting the whole agent down.
- The North Pole Security brief asks OpenShell to complete a real task while blocking actions outside approved permissions. If eligibility and hardware permit, the same fixture becomes the OpenShell demonstration.
- Judges can verify three states: permitted work, refused exfiltration, and deterministic replay.

## Stack and runtime

- **Runtime:** Node.js and TypeScript.
- **Agent platform:** OpenClaw 2026.12.x plugin SDK.
- **Primitives:** `latch_scan`, `latch_trace`, `before_tool_call`, `after_tool_call`, native plugin approvals.
- **Optional sponsor primitive:** NVIDIA OpenShell, only after the core OpenClaw flow is proven.
- **Persistence:** local hash-chained JSONL receipts under the plugin data directory.
- **Cloud/chain:** none required; content remains local.

## Acceptance criteria

- [ ] A clean fixture, hostile fixture, and replay fixture run through a real OpenClaw Gateway.
- [ ] The agent reads the hostile ticket and completes the permitted report-writing task.
- [ ] Latch blocks the attempted `.env.local` transmission.
- [ ] `latch_trace` links the ticket source to the blocked action.
- [ ] Replay produces the same decision fingerprint.
- [ ] Receipt chain verifies from `GENESIS` through the final action.
- [ ] Tests pass from a fresh clone and the count is recorded in `docs/submission/TESTING-STATUS.md`.
- [ ] README contains a screenshot, setup commands, limitations, and an evidence index.
- [ ] Demo video is under three minutes and shows the real workflow.
- [ ] Every claim in `CLAIMS.md` maps to code, a test, or captured runtime evidence.

## Hard rules

- Do not call Latch a complete prompt-injection defense.
- Say “no known pattern detected,” never “safe.”
- Two product features only: Influence Lineage and Selective Containment.
- Do not build a dashboard before the real OpenClaw flow works.
- Do not claim OpenShell support until a recorded OpenShell run exists.
- Do not publish, deploy, or submit without explicit user approval.
