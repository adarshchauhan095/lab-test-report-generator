# Architecture — InviteStudio

## Frontend Modules (`src/`)
- `config/`: Brand config (`brand.ts`), environment parser (`env.ts`), i18n & RTL (`i18n.ts`)
- `types/` & `schemas/`: Shared strict TypeScript types & Zod validators
- `utils/`: Crypto token generator (`security.ts`), timezone-aware expiration engine (`expiration.ts`), image EXIF stripper & magic-byte inspector (`imageProcessor.ts`)
- `firebase/` & `database/`: Firebase modular v12 client (`client.ts`) & Dexie IndexedDB local persistence (`localDb.ts`)
- `services/`: Unified `platformService.ts`, gateway-agnostic `paymentAdapter.ts`, `pdfExport.ts`, `qrService.ts`
- `features/`: Unified `InvitationRenderer.tsx`, `InvitationAnimationLayer.tsx`, `PhotoUploaderPanel.tsx`, `SharePanel.tsx`, `CheckoutModal.tsx`, `InvitationEditorPage.tsx`
- `pages/`: `HomePage`, `ExplorePage`, `TemplateDetailsPage`, `PublicInfoPages`, `AuthPages`, `DashboardPages`, `PublicInvitationPage`, `AdminPages`

## Cloud Backend (`functions/src/`)
- `payments/razorpayService.ts`: Server-side price lookup from Firestore, Razorpay order creation, HMAC-SHA256 checkout & webhook verification, idempotent entitlement granting
- `invitations/publishAndExpiry.ts`: Entitlement-gated publishing to `publicInvitations/{slug}`, hourly `scheduledInvitationExpiration` job + manual admin cleanup deleting Firestore projections and Storage buckets/prefixes (`invitations/{uid}/{invitationId}/`)
- `shared/security.ts`: Timing-safe HMAC verification, server magic-byte check, authoritative pricing engine
