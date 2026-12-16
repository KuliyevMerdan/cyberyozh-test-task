# syntax=docker/dockerfile:1

# Multi-stage build: the final image holds only Next.js "standalone" output
# (server.js, the node_modules it actually imports, static assets and public/).

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---- 1. Dependencies: re-installed only when package*.json change ----
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# ---- 2. Build ----
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Static pages are prerendered at build time, so the build needs access to the API.
ARG JSONPLACEHOLDER_URL=https://jsonplaceholder.typicode.com
ENV JSONPLACEHOLDER_URL=${JSONPLACEHOLDER_URL}
RUN npm run build

# ---- 3. Runtime ----
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# The official image ships an unprivileged "node" user; the server never runs as root.
# .next/standalone is complete: the postbuild script copied static assets and public/ into it.
COPY --from=builder --chown=node:node /app/.next/standalone ./

USER node
EXPOSE 3000

# During the start period the check runs every 2 s, so the container turns healthy right after boot.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --start-interval=2s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1

CMD ["node", "server.js"]
