# Deployment & External Setup Guide

This repository is **code-complete, SEO-optimized, and ready to deploy** as a static Astro 5 site with Firebase Auth & Cloud Firestore powering The Members’ Club, live Chat Salon, and Admin Console.

Everything that could be completed in code is already done (responsive full-bleed heroes, film grain & subtle uniform color grade, Schema.org JSON-LD on every route, `robots.txt`, `sitemap-index.xml`, `llms.txt`, `llms-full.txt`, PNG PWA icons + service worker, `vercel.json` & `public/_headers`, lazy Firebase loading on public pages, `firestore.rules`, Leave Club self-delete, Admin Reports moderation, and localhost-only demo gating).

Follow the steps below in order to launch cleanly into production.

---

## 1. Quick Summary of Accounts & Keys

| Service | Required? | Purpose |
| --- | --- | --- |
| **Hosting** (Vercel, Cloudflare Pages, or Netlify) | **Yes** | Builds & serves the static Astro site over HTTPS with security headers |
| **Custom Domain DNS** (`coreymylchreestofficial.com`) | **Yes** | Connects `www.coreymylchreestofficial.com` (canonical) with apex redirect |
| **Firebase (`corey-archive`)** | **Yes** | Passwordless Auth, Members approval queue, Live Chat, Reports |
| **Real Mailboxes** (`management@`, `community@`) | **Yes** | Receives published contact/editorial emails |
| **Google Search Console & Bing Webmaster Tools** | **Yes (SEO)** | Verifies domain & submits sitemap so search engines index quickly |
| **Resend + Cloudflare Turnstile** | Optional | Upgrade `/contact` from `mailto:` to server-side email delivery + auto-replies + anti-spam |

---

## 2. Hosting & Domain Deployment

Connect the GitHub repository (`zionthemountain/coreymylchreest-site`, branch `main`) to your host:

- **Framework preset:** Astro
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Node version:** `20+` (or `22+`)
- **Security headers:** Already configured automatically in:
  - `vercel.json` (for Vercel)
  - `public/_headers` (for Cloudflare Pages / Netlify)
- **Domain routing:**
  - Set `www.coreymylchreestofficial.com` as the **primary** domain (matches `astro.config.mjs`, canonical tags, `sitemap-0.xml`, `robots.txt`, and `llms.txt`).
  - Redirect the apex domain (`coreymylchreestofficial.com`) → `https://www.coreymylchreestofficial.com` (301/308 permanent redirect).

### Environment Variables to Set in Your Host

Copy keys from `.env.example`. Public Firebase values fall back to `corey-archive` if omitted, though setting them explicitly is recommended:

```env
PUBLIC_SITE_URL=https://www.coreymylchreestofficial.com
PUBLIC_FIREBASE_API_KEY=<from Firebase Console>
PUBLIC_FIREBASE_AUTH_DOMAIN=corey-archive.firebaseapp.com
PUBLIC_FIREBASE_PROJECT_ID=corey-archive
PUBLIC_FIREBASE_STORAGE_BUCKET=corey-archive.firebasestorage.app
PUBLIC_FIREBASE_MESSAGING_SENDER_ID=<from Firebase Console>
PUBLIC_FIREBASE_APP_ID=<from Firebase Console>
```

> **Note:** After changing any environment variable in Vercel/Cloudflare/Netlify, trigger a **fresh redeploy** — Astro bakes `PUBLIC_*` variables at build time.

---

## 3. Firebase Console Setup (`corey-archive`) — Required

Without these Console settings, passwordless sign-in and group chat rooms will fail in production.

1. **Authorized Domains**
   - Go to **Firebase Console → Authentication → Settings → Authorized domains**.
   - Add:
     - `www.coreymylchreestofficial.com`
     - `coreymylchreestofficial.com`
2. **Verify Sign-In Method**
   - **Authentication → Sign-in method → Email/Password**
   - Confirm **Email link (passwordless sign-in)** is **Enabled**.
3. **Deploy Firestore Security Rules**
   - Open **Firestore Database → Rules**, paste the full contents of `firestore.rules` from this repo, and click **Publish** (or run `firebase deploy --only firestore:rules`).
   - This enables:
     - Manual approval gate on `members/{uid}` + self-delete when a member clicks **Leave Club & Delete Profile**
     - Private `conversations/{uid}/messages` Direct Line
     - Group circles `rooms/announcements`, `rooms/salon`, `rooms/stage-screen`
     - Member `reports` collection (visible in `/admin`)
4. **Seed Your Administrator Account**
   - Sign in once via `/club/join` (or create a user in **Authentication → Users**) to get your Firebase Auth **UID**.
   - In **Firestore Database**, create document `admins/{your-uid}` with field:
     ```json
     { "email": "your-admin-email@example.com" }
     ```
   - You can now sign in at `/admin/login`.
5. **Custom Email Sender Domain (Recommended)**
   - **Authentication → Templates → SMTP settings / Customize domain**
   - Verify `coreymylchreestofficial.com` so magic sign-in links come from your domain instead of `firebaseapp.com` (prevents emails landing in spam).
6. **Restrict Browser API Key**
   - **Google Cloud Console → APIs & Services → Credentials →** select the Firebase browser API key.
   - Under **Application restrictions**, select **HTTP referrers (websites)** and allow:
     - `https://www.coreymylchreestofficial.com/*`
     - `https://coreymylchreestofficial.com/*`
     - `http://localhost:4321/*` (for local dev only)

---

## 4. Real Mailboxes & Optional Server-Side Contact Email

### Required Mailboxes
Ensure these published addresses actually deliver to monitored inboxes (e.g., Google Workspace, Zoho Mail, or Cloudflare Email Routing):
- `management@coreymylchreestofficial.com`
- `community@coreymylchreestofficial.com`

### Optional Upgrade: Server-Side `/api/contact` with Resend + Turnstile
Currently, the `/contact/` form validates enquiries on the client and launches a prefilled `mailto:` email routed to `management@` (Press/Booking) or `community@` (other topics), alongside direct links to UK/US representation (`Independent Talent Group`, `WME`). If you later want real server-side email submission + auto-replies + bot protection:
1. Add an Astro server adapter (`@astrojs/vercel` or `@astrojs/cloudflare`) in `astro.config.mjs`.
2. Verify your domain DNS (SPF/DKIM/DMARC) in **Resend** and create a **Full access** `RESEND_API_KEY`.
3. Create a free **Cloudflare Turnstile** widget to get `PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
4. Add those env vars to your host and create `src/pages/api/contact.ts`.

---

## 5. Post-Launch SEO & Search Engine Submission

All technical SEO is already built in (`Person` + `WebSite` `@graph`, `ProfilePage`, `CollectionPage`/`ItemList`, `TVSeries`/`Movie`/`TheaterEvent`, `ImageGallery`, `ContactPage`, `FAQPage`, `BreadcrumbList`, normalized trailing-slash canonicals, `max-image-preview:large`, per-page `1200×630` Open Graph cards, `llms.txt`, `llms-full.txt`, and lazy Firebase loading).

To actually index and rank in search engines:

1. **Google Search Console**
   - Add Domain property `coreymylchreestofficial.com` and verify via DNS TXT record.
   - Submit sitemap: `https://www.coreymylchreestofficial.com/sitemap-index.xml`.
   - Use **URL Inspection** to request indexing for `/`, `/about/`, `/work/`, `/gallery/`, `/press/`, `/contact/`.
2. **Bing Webmaster Tools** *(also powers ChatGPT Search & Microsoft Copilot)*
   - Import directly from Google Search Console (one click) and verify the sitemap is accepted.
3. **Structured Data & Speed Check**
   - Run **Google Rich Results Test** on `/`, `/about/`, and `/work/queen-charlotte/`.
   - Run **PageSpeed Insights** on mobile and desktop for `/` to verify Core Web Vitals (`LCP`, `INP`, `CLS`).
4. **High-Impact Off-Site Authority Signals**
   - On-page SEO alone gets the site technically clean; **authoritative backlinks** determine who ranks #1 for a person's name. If authorized, link the site from official profiles (Instagram bio, IMDb, Wikipedia/Wikidata, agency bio pages).

---

## 6. Legal, Domain & Launch Verification Checklist

- [ ] **Domain vs. Disclaimer Review:** Confirm whether using `official` in `coreymylchreestofficial.com` is authorized while site copy states it is an independent archive. Align domain or copy accordingly.
- [ ] **Media Rights Clearance:** Confirm usage rights/permissions for all editorial portraits and production stills under `src/assets/`.
- [ ] **Privacy & Terms Legal Review:** Review `/privacy/` and `/terms/` for UK/EU GDPR compliance regarding Firebase Auth emails, display names, 18+ confirmation, and member chat messages.
- [ ] **No Demo Mode in Production:** Confirm `Preview Members’ Room (Local Demo)` and `Preview Chat Salon (Local Demo)` do **not** appear on `https://www.coreymylchreestofficial.com/` (they are automatically gated to `localhost` / `127.0.0.1`).
- [ ] **End-to-End Club Smoke Test:**
  1. Apply via `/club/join` with a test email → confirm magic link arrives.
  2. Sign in at `/admin/login` → approve the test member.
  3. Open `/club/room` → verify card displays, print card works, and `/club/room/chat` opens.
  4. Send a message in `# The Salon` and `Direct Line`, test reporting a message, verify report appears in `/admin`, dismiss it.
  5. Test **Leave Club & Delete Profile** → verify `members/{uid}` is deleted, `cm_chat_18plus_${uid}` is cleared, `conversations/{uid}` deletion is attempted best-effort (admin-only under default rules), and Firebase Auth `deleteUser` is attempted (falling back cleanly to `signOut` if recent re-authentication is required).
- [ ] **PWA Install Test:** Open the live site on iOS Safari (**Share → Add to Home Screen**) and Android Chrome (**Install app**) and confirm the custom `CM` icon and standalone view work properly.
- [ ] **Security Headers Check:** Inspect response headers on the live URL (or via securityheaders.com) and confirm zero CSP errors in browser DevTools Console.
- [ ] **Optional Video Reels:** No `.mp4`/`.webm` video files are currently in the repo. To add looping muted background videos later, drop compressed H.264 `.mp4` files into `public/video/` and pass `backdropVideo="/video/your-clip.mp4"` to `<BaseLayout>`.
- [ ] **Dependency Notice:** `npm audit --omit=dev` flags advisories on `astro@5.18.2` / `sharp` / `esbuild` / `zod` build dependencies requiring a major upgrade (`astro@7.x`). Because the site outputs static HTML, those server/dev advisories do not execute at runtime in production, though upgrading Astro when ready is recommended.
