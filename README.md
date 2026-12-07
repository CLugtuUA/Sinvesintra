# Analytical Musings of Sinvesintra

An independent intellectual publishing platform for philosophy, psychology, metaphysics, esoteric studies, interdisciplinary research, and visual exploration.

## Technology Stack
- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 with live runtime CSS custom property tokens
- **3D Apparatus**: Three.js + React Three Fiber + Drei (built-in procedural Polyhedral Armillary + `.glb`/`.gltf` mounting)
- **Backend / Auth / Storage**: Supabase (PostgreSQL, SSR Auth, Row-Level Security, Storage)
- **Payments**: PayPal Orders API v2 (`@paypal/paypal-server-sdk` + `@paypal/react-paypal-js`) with webhook verification and private signed downloads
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
   - `PAYPAL_DONATION_PLAN_ID` (active monthly PayPal plan ID; required for monthly support)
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

Set the webhook ID as `PAYPAL_WEBHOOK_ID`. For monthly support, create an active USD plan with one regular monthly billing cycle in the same PayPal environment as your API credentials and set its ID as `PAYPAL_DONATION_PLAN_ID`; the server applies the donor-selected amount as the subscription price override. Keep sandbox and live plan IDs separate.

Paid bookstore checkout requires a signed-in reader account. Donations accept guest checkout and custom one-time or monthly amounts from $1 to $1,000 USD. Monthly gifts can be managed or cancelled in the donor's PayPal account; donations are voluntary support and are not represented as tax-deductible. Apply migrations `0010_payment_hardening.sql` and `0011_donations.sql` before enabling these payment flows. Keep `PAYPAL_CLIENT_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` server-only.

## Custom 3D Models
Visit `/admin/3d-scenes` to upload a `.glb` or `.gltf` asset to the `3d-models` bucket and toggle it active on `/experience`, or leave the built-in procedural Polyhedral Armillary active.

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
