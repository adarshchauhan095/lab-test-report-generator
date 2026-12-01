# Security Checklist

- [x] Zero `allow read, write: if true` rules in `firestore.rules` or `storage.rules`
- [x] Direct client writes to `payments`, `entitlements`, `publicInvitations`, `auditLogs`, and `cleanupLogs` denied (`allow write: if false`)
- [x] Admin access gated via `request.auth.token.admin == true` custom claims in Firestore/Storage Rules & Cloud Functions
- [x] Public invitation URLs use 16-char CSPRNG Base62 slugs (`crypto.getRandomValues` / `crypto.randomBytes`), no sequential IDs, no PII
- [x] Expired invitations blocked at Firestore Rules (`expiresAtTimestamp > request.time`), Storage cleanup, and UI fallback
- [x] Client & server magic-byte validation blocks SVG, HTML, XML, and mismatched file extensions
- [x] EXIF/GPS metadata stripped via offscreen Canvas re-encoding prior to upload
- [x] DOMPurify + Zod reject `<script>`, `javascript:`, `onerror=`, and `<iframe>` payloads
- [x] Razorpay secret keys isolated strictly inside Cloud Functions `defineSecret(...)` — never placed in `src/` or `.env.example`
- [x] Timing-safe `crypto.timingSafeEqual` for Razorpay checkout & webhook HMAC-SHA256 verification
- [x] Public invitations default `allowSearchIndexing: false` with dynamic `noindex,nofollow` meta tag
