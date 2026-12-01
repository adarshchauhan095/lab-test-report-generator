# Implementation Plan — InviteStudio

1. **Foundation & Design System**: Centralized `BRAND_CONFIG`, typography (`Cormorant Garamond` + `Plus Jakarta Sans`), multilingual dictionary + RTL support (`ar`, `ur`).
2. **Domain & Validation Layer**: Strict TypeScript interfaces (`src/types/domain.ts`) paired with Zod schemas (`src/schemas/validation.ts`) enforcing calendar validity, start < end time, URL safety, and XSS/markup rejection.
3. **Dual-Adapter Backend Service**: `platformService.ts` supporting Firebase SDK + HTTPS Cloud Functions when configured, and local IndexedDB + Sandbox Razorpay flow when unconfigured.
4. **Media Security & Privacy**: Raster-only magic-byte detection, EXIF removal via Canvas re-encoding, WebP resize + 320px thumbnail generation, and cascade Storage cleanup on expiry/deletion.
5. **Template & Animation Engine**: Single unified `InvitationRenderer` shared across previews, live editor, full-screen view, and `/i/:slug`.
6. **Payments & Entitlements**: Trusted server price computation (`calculateAuthoritativePrice`), HMAC-SHA256 signature & webhook verification (`functions/src/payments/razorpayService.ts`), and single-use/reusable entitlement tracking.
7. **Verification**: Vitest suites for validation, security rules, Cloud Function cryptography, PDF/QR export, and React UI integration.
