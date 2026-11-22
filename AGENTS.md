Use `src/lib/payment-content.ts` to centralize whether CMS guidance depends on the payment setting, so public, builder, and resume views stay consistent when payments are disabled.

Keep signup code format validation in a client-safe shared utility so the UI and its tests agree; Cloud Auth verifies codes and enforces code expiry and verification limits.

Load DOM-mutating third-party advertising scripts after initial hydration to avoid injected nodes causing React hydration mismatches.