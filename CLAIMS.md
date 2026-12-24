# Claims

This document records what Latch can currently prove. Claims without evidence remain explicitly unverified.

| ID | Claim | Status | Evidence |
|---|---|---|---|
| LATCH-001 | The core scanner detects the checked invisible-text, authority-override, secret-exfiltration, and Base64 fixtures. | Verified locally | `packages/core/src/scanner.test.ts` |
| LATCH-002 | The policy engine allows passive reads, reviews side effects, and blocks the checked destructive and exfiltration fixtures. | Verified locally | `packages/core/src/policy.test.ts` |
| LATCH-003 | A suspicious source is linked to later actions in the same run. | Verified locally | `packages/core/src/lineage.test.ts` |
| LATCH-004 | Replaying the same checked source and action produces the same decision fingerprint. | Verified locally | `packages/core/src/lineage.test.ts` |
| LATCH-004A | The core verifier accepts the checked intact receipt chain and rejects the checked modified chain. | Verified locally | `packages/core/src/receipts.test.ts` |
| LATCH-005 | The plugin works inside a real OpenClaw Gateway. | Unverified | Real Gateway transcript required. |
| LATCH-006 | Latch works with NVIDIA OpenShell. | Unverified | OpenShell integration and video required. |
| LATCH-007 | The receipt chain survives process restart and concurrent Gateway activity. | Unverified | Persistence and concurrency tests required. |
