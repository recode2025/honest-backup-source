# The legacy compose file runs PostgreSQL 15. Fresh deployments use PG_MAJOR=18.
ARG PG_MAJOR=15
FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS source
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY prisma ./prisma
COPY messages ./messages
COPY data/media.json ./data/media.json
COPY public/media ./public/media
COPY tsconfig.json ./
COPY src/lib/nav-icons.ts ./src/lib/nav-icons.ts
RUN ./node_modules/.bin/prisma generate

FROM source AS dbtools
USER node
CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

FROM source AS builder
COPY src ./src
COPY scripts/prepare-standalone.mjs ./scripts/
COPY next.config.ts postcss.config.mjs ecosystem.config.js ./
RUN ./node_modules/.bin/next build && node scripts/prepare-standalone.mjs

FROM base AS pg15client
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-client-15 && rm -rf /var/lib/apt/lists/*

FROM postgres:18-bookworm AS postgres18
FROM base AS pg18client
COPY --from=postgres18 /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc /etc/apt/keyrings/pgdg.asc
RUN echo 'deb [signed-by=/etc/apt/keyrings/pgdg.asc] https://apt.postgresql.org/pub/repos/apt bookworm-pgdg main' > /etc/apt/sources.list.d/pgdg.list \
  && apt-get update && apt-get install -y --no-install-recommends postgresql-client-18 && rm -rf /var/lib/apt/lists/*

FROM pg${PG_MAJOR}client AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 UPLOAD_DIR=/app/.local/uploads
RUN mkdir -p .local/uploads && chown -R node:node .local
COPY --from=builder --chown=node:node /app/.next/standalone ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
