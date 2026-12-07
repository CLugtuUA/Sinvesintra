# Analytical Musings of Sinvesintra

An independent intellectual publishing platform for philosophy, psychology, metaphysics, esoteric studies, interdisciplinary research, and visual exploration.

## Technology Stack
- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 with live runtime CSS custom property tokens
- **3D Apparatus**: Three.js + React Three Fiber + Drei (built-in procedural Polyhedral Armillary + `.glb`/`.gltf` mounting)
- **Backend / Auth / Storage**: Supabase (PostgreSQL, SSR Auth, Row-Level Security, Storage)
- **Payments**: PayPal Orders API v2 and PayMongo Hosted Checkout for GCash, with verified webhooks and private signed downloads
- **Deployment**: Vercel

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure:
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL` (project base URL, e.g. `https://<ref>.supabase.co`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_ENVIRONMENT`
   - `PAYMONGO_SECRET_KEY`, `PAYMONGO_WEBHOOK_SECRET` for GCash
3. Apply SQL migrations in your Supabase SQL Editor in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_storage_buckets.sql`
   4. `supabase/migrations/0004_admin_sinvesintra.sql`
   5. `supabase/migrations/0005_table_grants_and_backfill.sql`
   6. `supabase/migrations/0006_admin_access_controls.sql`
   7. `supabase/migrations/0007_promote_sivougastrell_admin.sql`
   8. `supabase/migrations/0008_reader_feedback.sql`
   9. `supabase/migrations/0009_six_editorial_themes.sql`
   10. `supabase/migrations/0010_payment_hardening.sql`
   11. `supabase/migrations/0011_donations.sql`
   12. `supabase/migrations/0012_paymongo_gcash.sql`
   13. `supabase/migrations/0013_visual_archive_films.sql`
   14. `supabase/migrations/0014_ethereal_psychedelic_themes.sql`
   15. `supabase/migrations/0015_remove_retired_themes.sql`
4. Keep **Confirm email** enabled in Supabase Authentication, then sign in at `/auth/sign-in` with the bootstrap administrator account to access `/admin`.
5. Run locally:
   ```bash
   npm run dev
   ```

## PayPal Webhook Setup
Point your PayPal Developer App Webhook to `https://<your-domain>/api/webhooks/paypal` subscribed to:
- `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED`, and `PAYMENT.CAPTURE.REVERSED`
- `PAYMENT.SALE.COMPLETED`, `PAYMENT.SALE.REFUNDED`, and `PAYMENT.SALE.REVERSED`
- `BILLING.SUBSCRIPTION.ACTIVATED`, `BILLING.SUBSCRIPTION.CANCELLED`, `BILLING.SUBSCRIPTION.SUSPENDED`, and `BILLING.SUBSCRIPTION.EXPIRED`

Set the webhook ID as `PAYPAL_WEBHOOK_ID`. The site accepts one-time donations only. Keep the sale and subscription events configured if there are monthly agreements created before this change; their payments and status changes will continue to be recorded.

## GCash Setup
Add a PayMongo webhook pointing to `https://<your-domain>/api/webhooks/paymongo` and subscribe to `checkout_session.payment.paid`. Set its signing secret as `PAYMONGO_WEBHOOK_SECRET` and your PayMongo secret API key as `PAYMONGO_SECRET_KEY`. Use test keys and a test webhook secret while validating the integration.

GCash checkout is offered for PHP-priced editions and PHP donations (PHP 1–100,000 per payment). PayPal remains available for bookstore products priced in other supported currencies and donations in other supported currencies. Payment completion is recorded only after the signed PayMongo webhook is verified. Keep both PayMongo variables server-only.

Paid bookstore checkout requires a signed-in reader account. Donations accept guest checkout and custom one-time amounts from $1 to $1,000 USD through PayPal, or PHP 1 to PHP 1,000 through GCash. Donations are voluntary support and are not represented as tax-deductible. Previously created monthly agreements remain active until cancelled by the donor in PayPal. Apply migrations `0010_payment_hardening.sql`, `0011_donations.sql`, and `0012_paymongo_gcash.sql` before enabling these payment flows. Keep `PAYPAL_CLIENT_SECRET`, `PAYMONGO_SECRET_KEY`, `PAYMONGO_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY` server-only.

## Custom 3D Models
Visit `/admin/3d-scenes` to upload a `.glb` or `.gltf` asset to the `3d-models` bucket and toggle it active on `/experience`, or leave the built-in procedural Polyhedral Armillary active.

## Visual Archive Films
Use `/admin/visual-archive` to catalog images and short films. Films accept MP4 and WebM and upload resumably in chunks to the private `visual-videos` bucket; configure Supabase Storage's per-file limit and project capacity for the film sizes you plan to host. Published films can be free or paid. Paid films use the existing reader sign-in, PayPal, and PHP-only GCash checkout, and playback is restricted to the purchaser's account. Apply `0013_visual_archive_films.sql` after the payment migrations.

## Appearance Themes
Ethereal is the default site theme. Visitors can select Visceral, Ethereal, Abyss, or Ex Voto from the color-theme menu and customize palettes in the Design panel. The Esoteric environment uses Abyss as its alternate default. Apply `0015_remove_retired_themes.sql` after the earlier migrations to retire Transcendent, Phantasm, and Psychedelic and update persisted site settings.

## Administrator Access
Use `/admin/access` to set or change the current administrator's password and approve additional administrator email addresses. Approved addresses are granted the administrator role when their account is created or when they next sign in. The dashboard does not send invitations; the email owner must authenticate through the configured Supabase provider.

Readers and visitors can submit feedback from the homepage. Submissions remain private until approved in `/admin/feedback`; approved notes are shown on the homepage. Apply `0008_reader_feedback.sql` to enable submissions and moderation.

For forgotten passwords, use **Forgot password?** on `/auth/sign-in`, then follow the email link to set a new password. Add `https://<your-domain>/auth/callback` to the Supabase Authentication redirect URL allowlist (and `http://localhost:3000/auth/callback` for local development).

## Verification Commands
```bash
npm run lint
npm run typecheck
npm run build
```
