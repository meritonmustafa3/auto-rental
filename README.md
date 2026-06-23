# Express Rent a Car

A car rental platform with a customer booking site and admin dashboard for fleet, contracts, and operations.

## Features

**Customer site** (`/`)
- Browse fleet with date-aware availability
- Category filters and booking requests with driver license upload
- Instant price estimate

**Admin dashboard** (`/admin/dashboard`)
- Fleet management (cars, units, maintenance, service, registration)
- Customer and contract management
- Website booking requests (accept creates customer + contract)
- Printable rental contracts

## Stack

- Next.js 16 (App Router) + React 19 + Tailwind CSS v4
- PostgreSQL via Prisma (Neon on Vercel)
- Vercel Blob for file uploads
- iron-session for admin authentication

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in values:

```bash
cp .env.example .env.local
```

For local development, start PostgreSQL:

```bash
docker compose up -d
```

Set `DATABASE_URL` in `.env.local` (see `.env.example`).

### 3. Run migrations and seed

```bash
npm run db:migrate
npm run db:seed
```

To import existing JSON data from `data/*.json`:

```bash
npm run db:import-json
```

### 4. Start the dev server

```bash
npm run dev
```

- Customer site: [http://localhost:3000](http://localhost:3000)
- Admin login: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

Default dev password: `admin123` (override with `ADMIN_PASSWORD` in `.env.local`).

## Deploying to Vercel

1. Connect the repository to Vercel
2. Add the **Neon Postgres** integration (sets `DATABASE_URL`)
3. Create a **Blob store** (sets `BLOB_READ_WRITE_TOKEN`)
4. Set `SESSION_SECRET` (32+ random characters) and `ADMIN_PASSWORD`
5. Optionally add **Upstash Redis** for login rate limiting

The `vercel.json` build command runs `prisma migrate deploy` before each deploy.

After first deploy, seed the database:

```bash
npx prisma db seed
```

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `BLOB_READ_WRITE_TOKEN` | Production | Vercel Blob token for uploads |
| `SESSION_SECRET` | Production | 32+ char secret for encrypted admin sessions |
| `ADMIN_PASSWORD` | Production | Admin dashboard password |
| `UPSTASH_REDIS_REST_URL` | No | Login rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | No | Login rate limiting |

## Customization

- **Fleet data**: Admin dashboard or `npm run db:seed` / `data/*.json` import
- **Branding**: [`src/lib/company.ts`](src/lib/company.ts)
- **Admin password**: `ADMIN_PASSWORD` in `.env.local`
