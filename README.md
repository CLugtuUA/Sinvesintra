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
   - `ADMIN_EMAIL` (restricts admin access and visibility exclusively to that email, e.g. `sinvesintra@gmail.com`)
   - `NEXT_PUBLIC_SUPABASE_URL` (project base URL, e.g. `https://<ref>.supabase.co`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_ENVIRONMENT`
3. Apply SQL migrations in your Supabase SQL Editor in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_storage_buckets.sql`
   4. `supabase/migrations/0004_admin_sinvesintra.sql`
   5. `supabase/migrations/0005_table_grants_and_backfill.sql`
4. Keep **Confirm email** enabled in Supabase Authentication, then register at `/auth/sign-up` with `sinvesintra@gmail.com` to access `/admin`.
5. Run locally:
   ```bash
   npm run dev
   ```

## PayPal Webhook Setup
Point your PayPal Developer App Webhook to `https://<your-domain>/api/webhooks/paypal` subscribed to `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED`, and `PAYMENT.CAPTURE.REVERSED`, and set `PAYPAL_WEBHOOK_ID`.

## Custom 3D Models
Visit `/admin/3d-scenes` to upload a `.glb` or `.gltf` asset to the `3d-models` bucket and toggle it active on `/experience`, or leave the built-in procedural Polyhedral Armillary active.

## Verification Commands
```bash
npm run lint
npm run typecheck
npm run build
```
