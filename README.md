Shopify AI Automation — Backend + Dashboard

Overview

- Backend: TypeScript/Node.js (Express) with SQLite via Prisma, Shopify webhook verification, job queue (DB-backed), basic AI provider abstraction (fake/OpenAI-ready), and scheduled tasks.
- Dashboard: Next.js (App Router) with simple pages for Metrics, Workflows (toggles), Logs, and Settings.
- Scope: A practical MVP mapped to your Mermaid diagram with hooks for expansion: order analysis, cart recovery copy, product optimization, review intelligence, and inventory forecasting.

Quick Start

1) Backend
- cd backend
- Copy `.env.example` to `.env` and fill values
- npm install
- npm run prisma:generate && npm run prisma:migrate
- npm run dev

2) Dashboard
- cd dashboard
- Copy `.env.local.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` (e.g., http://localhost:4000)
- npm install
- npm run dev

Shopify App/Webhooks

- Expose the backend (e.g., via ngrok) and set Shopify webhooks to `POST /api/webhooks/shopify`.
- Required headers: `X-Shopify-Topic`, `X-Shopify-Hmac-SHA256`, `X-Shopify-Shop-Domain`.
- Set `SHOPIFY_WEBHOOK_SECRET` in backend `.env`.

AI Providers

- Default is `FAKE` provider for local development. Set `AI_PROVIDER=openai` and `OPENAI_API_KEY` to enable OpenAI integration later.

Workflows Implemented (MVP)

- Orders: Enqueue `order_analyze` on `orders/create`.
- Carts: Enqueue `cart_recovery_generate` on `carts/update` (or adapt to your actual webhook topic).
- Products: Enqueue `product_optimize` on `products/update`.
- Reviews: Enqueue `review_intel` on `reviews/create` (adjust to your review app’s topic).
- Inventory: Daily cron enqueues `inventory_forecast`.

Notes

- The queue is a simple DB-backed worker suitable for a single-process dev deployment. For production, swap for Redis/BullMQ or a managed queue.
- The AI provider is stubbed to keep the MVP self-contained; plug in OpenAI/Cohere/Claude via the provider abstraction.

