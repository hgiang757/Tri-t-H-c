# ============================================================
# Triết Học Master — Multi-stage Production Dockerfile (Node 24)
# ============================================================
FROM node:24-slim AS builder

WORKDIR /app

COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm --prefix server install --no-audit --no-fund && npm --prefix client install --no-audit --no-fund

COPY server ./server
COPY client ./client

RUN npm --prefix client run build && npm --prefix server run build

# ============================================================
# Production Runtime Image
# ============================================================
FROM node:24-slim AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000
ENV DATABASE_PATH=/app/data/philosophy_master.db

COPY --from=builder /app/server/package.json ./server/package.json
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/src/db/migrations ./server/dist/db/migrations
COPY --from=builder /app/server/data ./server/data
COPY --from=builder /app/client/dist ./client/dist

RUN mkdir -p /app/data

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/dist/index.js"]
