# Testing status

This status is intentionally strict. A compiled plugin is not the same as a proven OpenClaw integration.

| Capability | Status | Evidence or blocker |
|---|---|---|
| Core TypeScript build | Yes | `npm run build` |
| Automated core tests | 12 passing | Scanner, policy, lineage, replay, and receipt-chain suites. |
| Deterministic replay fixture | Yes, locally | `packages/core/src/lineage.test.ts` |
| Hash-chained receipt logic | Yes, locally | Intact and modified-chain tests in `packages/core/src/receipts.test.ts`; Gateway persistence remains untested. |
| Real OpenClaw Gateway run | No | OpenClaw is not installed or exercised in this evidence set. |
| Real native approval prompt | No | Requires Gateway run. |
| OpenShell integration | No | Optional sponsor-track work; eligibility must be confirmed first. |
| Public repository | No | Publishing requires explicit user approval. |
| Live demo URL | No | Not required for the local plugin, but no public surface exists. |
| Demo video | No | Record only after the real workflow passes. |
| External testers | No | None yet. |
