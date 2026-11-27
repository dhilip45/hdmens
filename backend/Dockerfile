FROM node:22-alpine AS builder
WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci

COPY backend/ ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app

COPY --from=builder /app/backend/package*.json ./backend/
WORKDIR /app/backend
RUN npm ci --omit=dev

COPY --from=builder /app/backend/dist ./dist
COPY database /app/database
RUN mkdir -p /app/backend/uploads/products

EXPOSE 5000
CMD ["node", "dist/server.js"]
