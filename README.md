# Jerry Bites Express

Premium 3D interactive restaurant website with online ordering and a secure admin panel.

**Brand:** JERRY BITES · *Taste the world in every bite*  
**Display name:** Jerry Bites Express

## What’s included

- Cinematic logo intro and 3D / Normal experience switch (session-remembered)
- Scroll-triggered 3D burger assembly and Giant Shapater Roll cooking scenes (Three.js + React Three Fiber + GSAP ScrollTrigger)
- Full menu, deals, branches, and “I NEED THIS / I DON’T NEED THIS” selection flow
- Server-validated online ordering with permanent Postgres storage and order numbers
- Secure admin panel (`/admin`) for orders, products, 3D GLB uploads, deals, branches, and settings

## Stack

- Next.js 16 · React 19 · TypeScript · Tailwind CSS 4
- Prisma · PostgreSQL
- Three.js · React Three Fiber · Drei · GSAP
- Local disk or Supabase Storage for image / GLB uploads

## Local setup (Windows)

### 1. Install dependencies

```bash
cd jerry-bites-express
npm install
```

### 2. Start the project database

Uses a dedicated PostgreSQL cluster (port **5433**) so it does not clash with other installs:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/local-db.ps1 setup   # first time only
powershell -ExecutionPolicy Bypass -File scripts/local-db.ps1 start
```

This writes a private `.env` with `DATABASE_URL`, `AUTH_SECRET`, and the owner admin credentials.

### 3. Migrate and seed

```bash
npm run db:deploy
npm run db:seed
```

Seed is idempotent: existing slugs are left alone so admin edits are never overwritten.

### 4. Run

```bash
npm run assets   # optional: refresh brand / food images from assets-src
npm run dev      # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

## Admin

- Login: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)
- Dashboard: [http://localhost:3000/admin](http://localhost:3000/admin)

Owner email and password are in your local `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).  
**Never commit or publish those credentials.**

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Signs admin session cookies |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Used only by the seed to create the first owner |
| `UPLOAD_DIR` | Local upload folder (default `./storage/uploads`) |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for SEO / OG |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` + `SUPABASE_STORAGE_BUCKET` | Optional; switches uploads to Supabase Storage |

Copy keys from `.env` after `local-db.ps1 setup`. For production, point `DATABASE_URL` at a managed Postgres (Neon, Supabase, Railway, RDS, …) and set a strong unique `AUTH_SECRET`.

## Useful scripts

| Script | What it does |
|---|---|
| `npm run db:local` | Start the local Postgres cluster |
| `npm run db:migrate` | Prisma migrate (dev) |
| `npm run db:deploy` | Prisma migrate (deploy) |
| `npm run db:seed` | Seed categories, menu, deals, branches, settings |
| `npm run db:studio` | Prisma Studio |
| `npm run typecheck` | TypeScript check |
| `node scripts/api-smoke-test.mjs` | API smoke test against a running server |

## Promo notes baked into seed data

Some supplied price notes conflicted or needed owner confirmation. They are stored safely for admin review:

- Giant Shapater Roll: base **Rs. 600**; optional **Rs. 280** promo exists but is **off** until you enable it
- Small Pizza: separate options for **Rs. 350 promo** and **Rs. 600 BOGO** (not merged)
- Regular / Large pizza BOGO listings are separate deals you can toggle

## Deployment

1. Provision PostgreSQL and set env vars on the host
2. `npm run db:deploy && npm run db:seed`
3. `npm run build && npm start` (or deploy to your Node host / container)
4. Persist `UPLOAD_DIR` (or configure Supabase Storage) so product images and GLBs survive restarts

Live URL depends on where you host; this repo is deployment-ready once env + database are configured.
