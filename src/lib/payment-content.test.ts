import assert from "node:assert/strict";
import { shouldShowContentWhenPaymentsDisabled } from "./payment-content";

assert.equal(
  shouldShowContentWhenPaymentsDisabled(
    false,
    "How does payment verification work?",
    "Your download unlocks after payment approval.",
  ),
  false,
  "payment instructions are hidden while payment collection is disabled",
);

assert.equal(
  shouldShowContentWhenPaymentsDisabled(
    false,
    "Can I edit my resume later?",
    "Yes, you can reopen and update any saved resume.",
  ),
  true,
  "ordinary resume help remains visible while payment collection is disabled",
);

assert.equal(
  shouldShowContentWhenPaymentsDisabled(
    true,
    "How does payment verification work?",
    "Your download unlocks after payment approval.",
  ),
  true,
  "payment guidance remains available when payment collection is enabled",
);