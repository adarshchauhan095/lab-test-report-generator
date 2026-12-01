# Deployment & Setup Guide

## 1. Local Development Preview
```bash
npm install
npm run dev
```
Without `.env`, the app runs cleanly in **Local Sandbox Mode** (IndexedDB persistence + sandbox Razorpay flow) so every screen, editor step, PDF export, QR generator, and expiry lifecycle can be tested locally.

## 2. Firebase Provisioning (Required for Live Production SaaS)
1. Create a Firebase project on the **Blaze** plan (required for scheduled Cloud Functions & outbound Razorpay HTTPS requests).
2. Enable **Firebase Authentication** (Email/Password + Google Sign-In).
3. Enable **Cloud Firestore**, **Firebase Storage**, and **App Check (reCAPTCHA v3)**.
4. Copy `.env.example` to `.env` and populate public `VITE_FIREBASE_*` and `VITE_RAZORPAY_KEY_ID` values.
5. Set admin custom claim (`{ admin: true }`) via Firebase Admin SDK for operator UIDs.

## 3. Deploy Security Rules & Cloud Functions
```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,firestore:indexes,storage:rules
cd functions && npm install && npm run build && cd ..
firebase functions:secrets:set RAZORPAY_KEY_ID
firebase functions:secrets:set RAZORPAY_KEY_SECRET
firebase functions:secrets:set RAZORPAY_WEBHOOK_SECRET
firebase deploy --only functions
```

## 4. Preview vs Commercial Production Hosting
- **Development Preview:** GitHub Pages works cleanly via `npm run build` (`docs/` & root assets) with `HashRouter`. Note: Static GitHub Pages cannot serve dynamic per-slug `<meta og:title>` tags; for dynamic WhatsApp link previews per invitation slug, host behind **Firebase Hosting + Cloud Run / Cloud Functions OG SSR middleware** or Cloudflare Workers.
- **Commercial Production SaaS:** Deploy built `dist/` via `firebase deploy --only hosting` (or Vercel/Cloudflare Pages) with HTTPS enforced and live Razorpay webhooks pointed to `https://<region>-<project>.cloudfunctions.net/razorpayWebhook`.
