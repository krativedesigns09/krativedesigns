import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isSignupVerificationCode } from "./auth-code";

describe("signup verification code format", () => {
  it("accepts exactly six numeric digits", () => {
    assert.equal(isSignupVerificationCode("123456"), true);
  });

  it("rejects short, long, or non-numeric codes", () => {
    assert.equal(isSignupVerificationCode("12345"), false);
    assert.equal(isSignupVerificationCode("1234567"), false);
    assert.equal(isSignupVerificationCode("12a456"), false);
  });
});