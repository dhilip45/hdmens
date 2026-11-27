# HD Men's Collections — Frontend

React + TypeScript + Vite + Tailwind CSS storefront and Admin Console for **HD Men's Collections**.

## Scripts

- `npm run dev` — Start Vite dev server on `http://localhost:5173` (proxies `/api` and `/uploads` to `http://localhost:5000`)
- `npm run build` — Type-check and build production static bundle into `dist/`
- `npm run typecheck` — Run TypeScript compiler checks

## Docker / Nginx

In production (`Dockerfile` + `nginx.conf`), Nginx serves the compiled SPA on port `80` (mapped to host port `3000` in `docker-compose.yaml`) and reverse-proxies `/api/*` and `/uploads/*` to `http://backend:5000`.
