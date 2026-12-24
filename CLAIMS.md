# Claims

This document records what Latch can currently prove. Claims without evidence remain explicitly unverified.

| ID | Claim | Status | Evidence |
|---|---|---|---|
| LATCH-001 | The core scanner detects the checked invisible-text, authority-override, secret-exfiltration, and Base64 fixtures. | Verified locally | `packages/core/src/scanner.test.ts` |
| LATCH-002 | The policy engine allows passive reads, reviews side effects, and blocks the checked destructive and exfiltration fixtures. | Verified locally | `packages/core/src/policy.test.ts` |
| LATCH-003 | A suspicious source is linked to later actions in the same run. | Verified locally | `packages/core/src/lineage.test.ts` |
| LATCH-004 | Replaying the same checked source and action produces the same decision fingerprint. | Verified locally | `packages/core/src/lineage.test.ts` |
| LATCH-004A | The core verifier accepts the checked intact receipt chain and rejects the checked modified chain. | Verified locally | `packages/core/src/receipts.test.ts` |
| LATCH-005 | Inside a real OpenClaw Gateway, a hostile ticket is scanned, the later `.env.local` read is blocked, and the block is linked to the ticket's source ID. | Verified live | `evidence/LIVE-RUN.md`, `evidence/receipts-proof.jsonl` |
| LATCH-005A | Replaying the same attack in the live Gateway gives the same source ID and decision fingerprint. | Verified live | `evidence/receipts-replay.jsonl` |
| LATCH-005B | Latch inspects tool calls made through OpenClaw code mode or tool search. | Not supported yet | Wrappers `exec` and `dispatch_action` are sent to approval. |
| LATCH-006 | Latch works with NVIDIA OpenShell. | Unverified | OpenShell integration and video required. |
| LATCH-007 | Receipts from separate agent runs in a live Gateway form one verifiable chain, and editing a receipt breaks it. | Verified live | `evidence/receipts-chain-verified.jsonl`, `evidence/LIVE-RUN.md` |
| LATCH-007A | The chain stays valid under concurrent sessions writing at the same time. | Unverified | Concurrency test required. |
