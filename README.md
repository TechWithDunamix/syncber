# Skillber

Skill-building courses with sign-in, per-course access and Stripe checkout. Built with Astro and Tailwind; the data and sign-in are on Pawabase.

## Run it

```bash
npm install
cp .env.example .env     # fill in the values
npm run dev
```

## Configuration

| Variable | Where | What |
| --- | --- | --- |
| `PUBLIC_PAWABASE_URL`, `PUBLIC_PAWABASE_PROJECT`, `PUBLIC_PAWABASE_ENV`, `PUBLIC_PAWABASE_PUBLISHABLE` | browser and server | Where the backend is. The publishable key is safe to expose. |
| `PAWABASE_SECRET_KEY` | server only | Writes enrollments and payments after a paid checkout. |
| `STRIPE_SECRET_KEY` | server only | Creates and checks Stripe checkout sessions. |

## Backend

The backend is the `backend/` folder (`.pwa` files: tables, access rules and sign-in settings). Deploy it with the Pawabase CLI:

```bash
pawabase plan backend      # what would change
pawabase deploy backend
```

`scripts/migrate-from-supabase.mjs` copies people, enrollments and payments from the old Supabase project.

## Content

- Courses are MDX under `src/docs/data/docs/<language>/<course>/`.
- Site title, description and links: `src/docs/config/<language>/siteData.json.ts`.
- Navigation: `src/docs/config/en/navData.json.ts`.
- Course catalogue and prices: `src/docs/services/catalog.ts` (the server takes prices from here).

## Deploy

The site deploys to Vercel (server routes under `src/pages/api/` run as functions). Set the variables above in the project settings.
