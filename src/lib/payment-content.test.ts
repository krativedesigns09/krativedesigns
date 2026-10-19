import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shouldShowContentWhenPaymentsDisabled } from "./payment-content";

describe("payment-specific content visibility", () => {
  it("hides payment instructions while the payment system is disabled", () => {
    assert.equal(
      shouldShowContentWhenPaymentsDisabled(
        false,
        "How does payment verification work?",
        "Your download unlocks after payment approval.",
      ),
      false,
    );
  });

  it("keeps ordinary resume help visible while the payment system is disabled", () => {
    assert.equal(
      shouldShowContentWhenPaymentsDisabled(
        false,
        "Can I edit my resume later?",
        "Yes, you can reopen and update any saved resume.",
      ),
      true,
    );
  });

  it("preserves payment guidance when the payment system is enabled", () => {
    assert.equal(
      shouldShowContentWhenPaymentsDisabled(
        true,
        "How does payment verification work?",
        "Your download unlocks after payment approval.",
      ),
      true,
    );
  });
});