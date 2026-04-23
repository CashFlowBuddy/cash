# CashFlowBuddy

CashFlowBuddy is a marketplace web app for buying and selling used items, with built-in chat between buyers and sellers.

## What Is Included

- Next.js App Router frontend
- better-auth based login and session handling
- Listing browse, details, save, and creation flows
- User profile and seller profile pages
- Role-based admin dashboard
- Real-time chat with Socket.IO
- Tailwind v4 + shadcn/ui component system

## Documentation

Project-level docs are available in the docs folder:

- [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [API_CONTRACTS.md](docs/API_CONTRACTS.md)
- [STYLE_GUIDE.md](docs/STYLE_GUIDE.md)
- [ROUTING.md](docs/ROUTING.md)

## Requirements

- Node.js 20+
- pnpm
- A running backend API that provides the expected endpoints

## Environment Variables

Create a `.env` file in the project root.

Minimum variables used by this frontend:

- `API_URL` (example: `http://localhost:3000`)
- `NEXT_PUBLIC_API_URL` (example: `http://localhost:3000`)
- `DATABASE_URL` (required by Prisma config when running Prisma tasks)

Notes:

- Next.js rewrites route `/api/*` and `/uploads/*` to `${API_URL}`.
- Auth server-side client and listing metadata calls also rely on `API_URL`.
- Chat socket uses `NEXT_PUBLIC_API_URL` and falls back to `http://localhost:3000`.

## Local Development

Install dependencies:

```bash
pnpm install
```

Run the app in development mode:

```bash
pnpm dev
```

By default, Next.js runs on port 3000 unless overridden.

## Build and Run Production Locally

```bash
pnpm build
pnpm start
```

## Lint

```bash
pnpm lint
```

## Docker

Build and run with docker compose:

```bash
docker compose up --build
```

Current compose setup:

- Builds from `Dockerfile` target `runner`
- Exposes app on port `3001`
- Loads environment from `.env`

## Project Structure (High Level)

- `app/` route pages and route layouts
- `components/` reusable UI and feature components
- `components/ui/` shadcn/ui primitives
- `hooks/` reusable hooks (chat socket, responsive helpers)
- `lib/` API client, auth client, shared types, helpers
- `docs/` architecture and standards documentation

## Key Behaviors

- Public browsing and listing details
- Protected profile and chat areas
- Admin-only management tools behind role guard
- URL-driven filtering on home page (`category`, `search`)

## Notes

- This repository currently represents the frontend and expects a compatible backend.
- See [API_CONTRACTS.md](docs/API_CONTRACTS.md) for the endpoints used by the frontend.
