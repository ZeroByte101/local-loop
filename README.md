# Local Loop

Local Loop is a Next.js App Router app for a hyperlocal discovery engine.

Positioning:

- A real-time neighborhood feed for what is happening and who can help nearby.

Core differentiators:

- A neighborhood homepage with a map/list split view
- Happening Now and Trending panels
- Trust layer via verified organizers
- Micro-community categories (study, repair, volunteer, food, events)
- Filters for category, date window, and distance radius
- Zero-friction posting (no login required)
- Bookmarks and recommendations
- Newsletter signup

## Tech Stack


## Automation scripts

The repo includes a few helper scripts to automate common tasks.

- Apply DB schema to Supabase (requires service role key):

```bash
# set these in your shell or CI environment
export NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<SERVICE_ROLE_KEY>"
npm run apply-schema
```

- Smoke tests (run against a running dev server on localhost:3000):

```bash
# start dev server in a separate terminal
npm run dev

# then in another terminal
npm run smoke-test

# optional: override base URL
SMOKE_BASE_URL="http://localhost:3000" npm run smoke-test
```

Notes:
- `apply-schema` reads `supabase/schema.sql` and attempts to apply it via the Supabase REST SQL endpoint — you must run this with a valid `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
- `smoke-test` makes a few API calls to the local server to exercise `/api/listings`, `/api/recommendations`, and `/api/bookmarks`. Start the dev server first.

If you'd like, I can run `npm run apply-schema` for you now (you must provide the Supabase service role key), or start the dev server and run the smoke tests locally.

## Data Model

- Seed listings are bundled in the app for instant startup
- If Supabase env vars are present, listings/newsletter/bookmarks/recommendations sync to Supabase
- If Supabase is not configured, the app falls back to localStorage for all user interactions

## Setup

```powershell
npm install
```

Create a `.env.local` file:

```powershell
NEXT_PUBLIC_MAPBOX_TOKEN=your_token_here
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
UPSTASH_REDIS_REST_URL=your_upstash_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_rest_token
ADMIN_DASHBOARD_KEY=choose_a_strong_admin_key
```

Supabase is optional for local experimentation, but required for production persistence.
`SUPABASE_SERVICE_ROLE_KEY` enables the server-side write API used by listings/newsletter/bookmarks/recommendations.

## Supabase Schema

1. Open your Supabase project SQL editor.
2. Run [supabase/schema.sql](supabase/schema.sql).
3. Confirm these tables were created:
- listings
- newsletter_subscribers
- bookmarks
- recommendations
- listing_reports
- abuse_logs

If you want starter data in Supabase, insert a few rows into listings manually from the table editor.

Run the app:

```powershell
npm run dev
```

Production build:

```powershell
npm run build
npm run start
```

If port 3000 is already in use, run:

```powershell
npm run start -- -p 3001
```

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the project in Vercel.
3. Add environment variables from `.env.local` in Vercel project settings.
4. Deploy.

## Security Model

- Client reads listing data through public-safe paths.
- Client writes go through Next.js API routes with payload validation.
- API routes use `SUPABASE_SERVICE_ROLE_KEY` on the server only.
- API abuse and validation events are logged into `abuse_logs`.
- Auto-flagged suspicious listings are stored in `listing_reports`.

## API Rate Limits

Anonymous endpoints include IP-based limits:

- `POST /api/listings`: 12 requests per 10 minutes
- `POST /api/newsletter`: 10 requests per 15 minutes
- `GET /api/bookmarks`: 150 requests per 5 minutes
- `POST /api/bookmarks`: 60 requests per 5 minutes
- `DELETE /api/bookmarks`: 60 requests per 5 minutes
- `GET /api/recommendations`: 120 requests per 5 minutes
- `POST /api/recommendations`: 60 requests per 5 minutes

When exceeded, APIs return HTTP 429 with a `retry-after` header.

Rate limiting behavior:

- If Upstash env vars are configured, limits are distributed across instances.
- If Upstash env vars are missing, limits fall back to in-memory per instance.

## Admin Moderation

- Open [app/admin/page.tsx](app/admin/page.tsx) in the browser at `/admin`.
- Enter `ADMIN_DASHBOARD_KEY` to load flagged listings.
- Data is served by [app/api/admin/flagged/route.ts](app/api/admin/flagged/route.ts).

## MVP Sequence

1. Launch with listings + map + add form.
2. Populate a single neighborhood with real manual data.
3. Share in local groups and validate usage.
4. Iterate on trust, recommendations, and micro-community loops.
