# HD Men's Collections — Backend REST API

Node.js + Express + TypeScript + MySQL 8 REST API server.

## Scripts

- `npm run dev` — Run development server with hot-reload (`tsx watch src/server.ts`)
- `npm run build` — Compile TypeScript into `dist/`
- `npm start` — Run compiled production server
- `npm run migrate` — Execute SQL schema migrations (`database/migrations/migrate.js`)
- `npm run seed` — Seed 100 sample Indian customers, 12 categories, 60 products, 36 orders, coupons & admin user

## Startup Behaviour

On startup (`src/config/database.ts`), the server waits for MySQL with configurable retries (`DB_RETRY_ATTEMPTS`, `DB_RETRY_DELAY_MS`), runs pending migrations if `AUTO_MIGRATE=true`, and seeds initial records idempotently if `AUTO_SEED=true`.
