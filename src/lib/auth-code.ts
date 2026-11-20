export function isSignupVerificationCode(value: string): boolean {
  return /^\d{6}$/.test(value);
}