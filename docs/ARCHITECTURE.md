# Analytical Musings of Sinvesintra — Architecture & Stage Log

## Stack & Verified Dependencies
- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 with runtime CSS custom property token mapping
- **3D Engine**: Three.js + React Three Fiber v9 + Drei v10 (bespoke procedural sculptural apparatus + swappable `.glb`/`.gltf` loader via `scene_models`)
- **Backend / Auth / Storage**: Supabase (PostgreSQL, SSR Auth, Row-Level Security, Storage)
- **Payments**: PayPal (`@paypal/paypal-server-sdk` + `@paypal/react-paypal-js`) with account-bound bookstore checkout, guest one-time/monthly donations, idempotent order/capture handling, atomic Supabase settlement, subscription lifecycle tracking, deduplicated webhooks, refund handling, and short-lived signed download URLs
- **Deployment**: Vercel

## Core Content Principles
- Zero hardcoded publication titles, categories, prices, or collection names.
- Zero fictional articles, essays, quotations, biographies, or research content.
- Empty archive states render cleanly as scholarly colophon / catalog notices until authored through `/admin`.

## Stage Progress
- [x] Stage 0: Workspace inspection, architecture, schema, design tokens, risk register, file structure
- [x] Stage 1: Foundation, tooling, typography, dual appearance environments, live customizer, masthead & empty-state shell
- [x] Stage 2: Supabase schema, RLS policies, storage buckets, SSR Auth & Admin RBAC
- [x] Stage 3: Administrative Dashboard core & taxonomies (Categories, Custom Publication Types, Collections, Site Defaults)
- [x] Stage 4: Publications CMS, Writing Archive & Immersive Reading Environment
- [x] Stage 5: Visual Archive & 3D Experience (bespoke procedural model + custom `.glb`/`.gltf` mounting)
- [x] Stage 6: Digital Bookstore (PayPal integration), Orders, Entitlements & Reader Library
- [x] Stage 7: Newsletter, First-Party Analytics, Responsive/A11y Audit & Vercel Hardening

