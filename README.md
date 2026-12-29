# Deal Radar

Smart deal-closing assistant for real estate agents.

**Live app:** <https://deal-radar-sooty.vercel.app>

Deal Radar tells an agent **which customer and which listing to work on today, why, and what the next step is** — instead of leaving them to guess from a scattered CRM.

![Deal Radar Today dashboard](docs/screenshot.webp)

## What it does

- **Today dashboard** — closing soon, going cold, open objections, overdue follow-ups, and best listing matches in one prioritized feed.
- **Explainable deal scores** — every customer gets a 0–100 score with weighted, human-readable reasons (recency, visits, budget fit, listing match, negotiation signal, follow-up health).
- **Property matching** — ranks available listings for each customer with the reasons behind every match.
- **Interaction logging** — calls, visits and messages update the deal stage, recalculate scores and surface the next best action.
- **Optional AI layer** — Gemini extracts buying signals from notes and writes a plain-language "story behind this deal". Without an API key the app works fully; only the AI panel is hidden.
- **Auth + isolation** — email/password auth through Supabase, cookie-based sessions, and Row Level Security so each agent only ever sees their own customers and listings.

## Architecture

| Layer | Choice |
|---|---|
| Frontend + backend | Next.js 15 (App Router) + TypeScript |
| Database / auth | Supabase (Postgres + Row Level Security) |
| AI (optional) | Google Gemini API — server-side only, swappable |
| Styling | Tailwind CSS v4, Inter, English LTR |

## Quick start

### 1. Install packages

```bash
npm install
```

### 2. Configure environment variables

Create `.env.local` from `.env.example`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # seed script only — never expose to the browser
GEMINI_API_KEY=AIza...              # optional
GEMINI_MODEL=gemini-2.0-flash
```

Get the Supabase values from **Supabase Dashboard → Project Settings → API** and a free Gemini key from [Google AI Studio](https://aistudio.google.com/apikey). Never commit keys.

### 3. Create the database tables

Run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) in the Supabase Dashboard → SQL Editor. It creates the tables, RLS policies and the new-user trigger.

### 4. Run

```bash
npm run dev
```

Open `http://localhost:3000`, sign up, and you are in.

### 5. Sample data & live demo

The login page includes an **Explore the live demo** button that signs visitors into a
shared, pre-seeded sample workspace (`demo@dealradar.app` / `DemoRadar2026!`).
New signups automatically receive the same sample workspace, and any empty account
can load it from the dashboard with **Load sample data**.

To (re)build the demo workspace from `lib/sample-data.json`:

```bash
npm run seed:demo
# or seed an existing empty account:
node scripts/seed-demo.mjs --email you@example.com
```

The script uses `SUPABASE_SERVICE_ROLE_KEY` and never runs in the browser.
`npm run seed` remains available for seeding a single account with the older minimal sample.

## Tests & quality checks

```bash
npm test           # scoring + AI unit tests (Vitest)
npm run typecheck  # TypeScript
npm run lint       # ESLint (Next.js config)
npm run build      # production build
```

Current coverage: 28+ unit tests across deal scoring, property matching, next-action logic,
formatting helpers, sample-data integrity and the Gemini prompt/parsing layer. Every Gemini call is mocked in tests — no network or real key needed.

## Scoring logic (v1)

Deal Score weights:

| Factor | Weight |
|---|---|
| Recency of interaction | 20% |
| Completed visit | 20% |
| Budget fit | 15% |
| Best listing match | 15% |
| Negotiation signal | 15% |
| Follow-up health | 15% |

All calculations are deterministic and explainable. The LLM only interprets free-text notes (sentiment, objection, buying signal, next step) and narrates the deal; it never changes the math.

## Pages

- `/login` — sign in / sign up
- `/dashboard` — Today view: Closing soon, Going cold, Open objection, Overdue follow-up, Best listing match
- `/customers` — list, filters, new-customer form
- `/customers/[id]` — score breakdown, suggested listings, interaction form, AI insight, history
- `/properties` — list + new-listing form
- `/properties/[id]` — details, matching customers, feedback
- `/settings` — AI status and profile

## API

All routes require an authenticated session.

```
GET/POST                /api/customers
GET/PATCH/DELETE        /api/customers/:id
GET/POST                /api/properties
GET/PATCH/DELETE        /api/properties/:id
POST                    /api/interactions        # updates stage + score, runs AI extraction
GET                     /api/score/customer/:id
GET                     /api/match/customer/:id
GET                     /api/today
GET                     /api/ai/insight?customer_id=:id
```

## Security

- RLS on every table: each user only sees rows they own.
- Every API route verifies the Supabase session server-side.
- `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are read only in server code and never appear in the client bundle.
- AI output is treated as untrusted text and only rendered as plain text.
- This product is a decision-support aid, not a guarantee of closing a deal or a property appraisal.

## Project structure

```
app/            pages, layouts, API routes
components/     UI (dashboard cards, forms, AI insight, layout shell)
lib/            scoring, AI provider, validation schemas, formatting, Supabase clients
supabase/       SQL migration with tables, RLS policies and triggers
tests/          Vitest unit tests
scripts/        seed script
docs/           README media
public/og.png   social share image
```

## Deployment

The app is deployed on Vercel from this repository. Set the environment variables above in **Vercel → Project Settings → Environment Variables**, and configure the deployment URL in **Supabase → Authentication → URL Configuration** as a redirect/site URL.

## License

[MIT](LICENSE) © 2026 Aria Shabani
