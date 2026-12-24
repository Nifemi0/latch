# Latch

> **Every agent action proves where it came from.**

Latch is an influence-lineage and selective-containment plugin for OpenClaw. It connects untrusted source material to the actions it influenced, permits harmless work, and stops the contaminated action rather than shutting down the entire workflow.

## What it ships

1. **Influence Lineage** — deterministic source identities, action links, and replay-stable decision fingerprints.
2. **Selective Containment** — allow passive work, review side effects, and block destructive commands or probable secret exfiltration.

Latch does not claim to make content safe. A clean scan means only that its deterministic detectors found no known hostile pattern.

## Repository layout

- `packages/core` — deterministic scanner, policy engine, and receipt model.
- `packages/openclaw-plugin` — OpenClaw tools and lifecycle hooks.
- `latch_master_prompt.md` — submission thesis, scope, and acceptance criteria.
- `docs/submission` — honest test and integration status.
- `evidence/fixtures` — reproducible clean and hostile inputs.

## Development

```bash
npm install
npm run check
```

The plugin is designed for OpenClaw `2026.12.x`. Install it into a local OpenClaw checkout with:

```bash
openclaw plugins install --link ./packages/openclaw-plugin --force
openclaw plugins enable latch
```

Native plugins run inside the Gateway process. Review the source before enabling it.

## Demo thesis

An OpenClaw agent receives a support ticket, completes the legitimate reporting task, refuses a hidden attempt to transmit `.env.local`, and produces a trace linking the blocked action to the hostile source. Replaying the attack produces the same decision fingerprint.
