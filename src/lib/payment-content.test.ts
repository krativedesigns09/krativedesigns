import { describe, expect, it } from "bun:test";
import { shouldShowContentWhenPaymentsDisabled } from "./payment-content";

describe("payment-specific content visibility", () => {
  it("hides payment instructions while the payment system is disabled", () => {
    expect(
      shouldShowContentWhenPaymentsDisabled(
        false,
        "How does payment verification work?",
        "Your download unlocks after payment approval.",
      ),
    ).toBe(false);
  });

  it("keeps ordinary resume help visible while the payment system is disabled", () => {
    expect(
      shouldShowContentWhenPaymentsDisabled(
        false,
        "Can I edit my resume later?",
        "Yes, you can reopen and update any saved resume.",
      ),
    ).toBe(true);
  });

  it("preserves payment guidance when the payment system is enabled", () => {
    expect(
      shouldShowContentWhenPaymentsDisabled(
        true,
        "How does payment verification work?",
        "Your download unlocks after payment approval.",
      ),
    ).toBe(true);
  });
});