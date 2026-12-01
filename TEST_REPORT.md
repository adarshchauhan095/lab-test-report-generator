# Test Report — InviteStudio

**Test Runner:** Vitest v5.1.1 + React Testing Library + JSDOM / Node  
**Latest Execution:** 6 Test Files Passed, **24 / 24 Tests Passed**

| Test Suite | Scope Covered | Status |
| :--- | :--- | :--- |
| `validationAndSecurity.test.ts` | Calendar/past date checks, start < end time, XSS payload rejection, magic-byte SVG/HTML blocking, CSPRNG slug uniqueness, WhatsApp encoding, coupon price calculation | Passed (7/7) |
| `expirationAndEntitlements.test.ts` | Exact 3 free template invariant, multi-function wedding final-date expiry, expired state gating, Arabic/Urdu RTL detection | Passed (4/4) |
| `cloudFunctionsSecurity.test.ts` | Timing-safe Razorpay HMAC-SHA256 payment & webhook signature verification, tampered payload rejection, server binary magic-byte check, authoritative server pricing | Passed (4/4) |
| `pdfAndQr.test.ts` | QR Code PNG generation and multi-function A4 PDF Blob export | Passed (2/2) |
| `appUiIntegration.test.tsx` | Full `<App />` mount, homepage CTA & 3 free templates render, Arabic RTL renderer check, `<ExpiredInvitationPage />` privacy verification | Passed (3/3) |
| `e2eFlowAndSecurity.test.tsx` | Explore filtering & search, `firestore.rules` & `storage.rules` policy assertions, timezone expiry accuracy, paid pricing non-zero checks | Passed (4/4) |

## Production Build & Bundle Integrity
- `tsc`: 0 errors
- `vite build`: Succeeded with route-level & vendor code splitting (`vendor-firebase`, `vendor-motion`, `vendor-export`, `vendor-charts`)
- `node scripts/verifyBundle.js`: All checks passed
