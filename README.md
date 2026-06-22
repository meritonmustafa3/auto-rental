# Veloce Rentals

A modern car rental website with a customer-facing booking site and an admin dashboard to manage requests.

## Features

**Customer site** (`/`)
- Sleek dark luxury design
- Browse fleet with category filters
- Simple booking flow (name, email, phone + dates)
- Instant price estimate

**Admin dashboard** (`/admin/dashboard`)
- View all booking requests
- Accept or reject pending requests
- Stats: pending, accepted, rejected, revenue
- Password-protected login

## Getting started

```bash
cd car-rental
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the customer site.

Admin login: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

Default password: `admin123` (change in `.env.local`)

## Customization

- **Cars**: Edit `src/lib/cars.ts` to add/remove vehicles
- **Admin password**: Set `ADMIN_PASSWORD` in `.env.local`
- **Branding**: Update "Veloce" name in components and `layout.tsx`
