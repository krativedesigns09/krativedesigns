const PAYMENT_CONTENT_PATTERN = /\b(payment|payments|paywall|paid|price|pricing|fee|fees|refund|upi|utr|transaction id|payment verification|payment approval|payment approved|payment rejected|free|cost|charge|new resume.{0,50}payment|payment.{0,50}download)\b/i;

export function isPaymentSpecificContent(...values: Array<string | null | undefined>): boolean {
  return PAYMENT_CONTENT_PATTERN.test(values.filter(Boolean).join(" "));
}

export function shouldShowContentWhenPaymentsDisabled(
  paymentEnabled: boolean,
  ...values: Array<string | null | undefined>
): boolean {
  return paymentEnabled || !isPaymentSpecificContent(...values);
}