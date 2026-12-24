import assert from "node:assert/strict";
import test from "node:test";
import { chainReceipt, verifyReceiptChain } from "./receipts.js";
import type { Receipt } from "./types.js";

function fixture(id: string, decision: string): Receipt {
  return {
    id,
    createdAt: "2026-12-20T00:00:00.000Z",
    kind: "tool-call",
    subject: "run:demo",
    decision,
    summary: decision,
    evidence: { fixture: true }
  };
}

test("verifies an intact receipt chain", () => {
  const first = chainReceipt(fixture("one", "allow"), 1);
  const second = chainReceipt(fixture("two", "block"), 2, first.receiptHash);
  assert.equal(verifyReceiptChain([first, second]), true);
});

test("rejects a modified receipt chain", () => {
  const first = chainReceipt(fixture("one", "allow"), 1);
  const second = chainReceipt(fixture("two", "block"), 2, first.receiptHash);
  second.receipt.decision = "allow";
  assert.equal(verifyReceiptChain([first, second]), false);
});
