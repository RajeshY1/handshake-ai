# Handshake AI — A2A Negotiation CRM

**Where AI Agents Negotiate. Humans Close.**

Handshake AI is a modern, AI-powered, Agent-to-Agent (A2A) B2B Negotiation CRM. A company's AI Sales Twin negotiates with a prospective customer's AI Procurement Agent inside a controlled negotiation sandbox — automating discovery, requirement matching, compliance verification, and pricing negotiation before human sales handoff.

## Features

- **Dashboard** — Live metrics: total deals, active negotiations, pre-agreed deals, pending approvals, completed negotiations, and total proposed contract value.
- **New Customer Deal** — Enter customer details, seat count, target budget, and buyer requirements (SOC2, Net-60, Custom SLA, EU Data Residency). One click launches the A2A negotiation.
- **Negotiation Sandbox** — Watch the Buyer Procurement Agent and Seller AI Sales Twin negotiate through 8 stages: connection → discovery → requirement matching → compliance verification → pricing proposal → buyer counteroffer → seller response → outcome.
- **Sales Twin Configuration** — Configure company/product info, pricing guardrails (min contract price, max discount), business policies, compliance capabilities, and a knowledge base.
- **Compliance & Security** — View per-requirement verification results (VERIFIED / NOT SUPPORTED / HUMAN REVIEW REQUIRED) and security principles.
- **Human Handoff** — Review pre-agreed deals with AI-generated summaries, full transcripts, and unresolved conditions. Approve, request changes, or reject.
- **Deal History** — Complete persistent record of all deals with details and negotiation outcomes.
- **API & Integrations** — REST API for programmatic access.

## Tech Stack

- **Frontend:** React + TypeScript + Tailwind CSS + Vite
- **Backend:** Supabase (PostgreSQL database + Edge Functions)
- **Icons:** lucide-react

## Setup

### Prerequisites

- Node.js 18+

### Installation

```bash
npm install
npm run dev
```

The dev server runs automatically in Bolt. For local development:

```bash
npm install
npm run dev    # start Vite dev server
npm run build  # production build
npm run typecheck  # TypeScript check
```

### Environment Variables

Supabase credentials are pre-configured in `.env`:

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anon key (used by the frontend)
- `SUPABASE_URL` — Used by edge functions (server-side)
- `SUPABASE_SERVICE_ROLE_KEY` — Used by edge functions (server-side)
- `SUPABASE_DB_URL` — Database connection string

**Never expose the service role key in client-side code.** It is only used in the edge function.

### Database

The database schema is applied via Supabase migrations. Tables:

- `sales_twin_config` — Sales Twin configuration (singleton)
- `deals` — Customer deals with requirements
- `negotiations` — Negotiation sessions
- `negotiation_messages` — Agent transcript messages
- `compliance_checks` — Per-requirement verification results
- `human_handoffs` — Human handoff records
- `audit_logs` — Audit trail

All tables have Row Level Security enabled. Since this is a single-tenant demo with no auth, policies are open to `anon` and `authenticated` roles.

### API

The REST API is served by a Supabase Edge Function at `/functions/v1/handshake-api`:

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/deals` | Create a new deal |
| GET | `/api/deals` | List all deals |
| GET | `/api/deals/:id` | Get a specific deal |
| POST | `/api/negotiations/start` | Start an A2A negotiation |
| GET | `/api/negotiations/:id` | Get negotiation with transcript |
| POST | `/api/negotiations/:id/counteroffer` | Submit a buyer counteroffer |
| POST | `/api/negotiations/:id/approve` | Approve deal |
| POST | `/api/negotiations/:id/reject` | Reject deal |
| GET | `/api/sales-twin/configuration` | Get Sales Twin config |
| PUT | `/api/sales-twin/configuration` | Update Sales Twin config |

All requests require `Authorization: Bearer <anon-key>` header.

## AI Configuration

The negotiation engine runs in **DEMO MODE** using deterministic buyer and seller agent logic. This is clearly labeled throughout the UI.

To enable real LLM-driven negotiation:
1. Add an LLM API key as a Supabase edge function secret (e.g. `OPENAI_API_KEY`).
2. Modify the `simulateNegotiation` function in `supabase/functions/handshake-api/index.ts` to call the LLM API.
3. Redeploy the edge function.

The deterministic simulator enforces all pricing guardrails (minimum contract price, maximum discount) server-side regardless of AI mode.

## Demo Scenario

A fictional demo scenario is preloaded: Handshake Technologies (seller) negotiating with Stripe (buyer) for 250 seats at a $75,000 target budget with SOC2, Net-60, Custom SLA, and EU Data Residency requirements. Click "Load Demo Scenario" on the New Customer Deal page.

**Note:** This is fictional demo data, not an actual Stripe customer or integration.

## Security

- Pricing guardrails enforced server-side (min $50,000 contract, max 15% discount by default)
- Compliance results never fabricated — unsupported requirements flagged as NOT SUPPORTED
- Seller pricing policies and internal documents never exposed to buyer agent
- Buyer-provided content treated as untrusted input
- All actions logged to audit trail
- Human approval mandatory before final commitment

This is a prototype. Do not claim production security certification based on this system.
