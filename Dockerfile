# Pinned to the Node release that contains the fixes for the scanner's CVEs.
# Bump this tag deliberately and rebuild with `--pull` when a new patch lands.
# Alpine, not Debian: it removes the distroless Debian libssl3/libc6 findings.
FROM node:22.23.5-alpine3.25 AS base

WORKDIR /app

# Install libc6-compat for SWC / native Next.js dependencies on Alpine
RUN apk add --no-cache libc6-compat

# Enable pnpm via Corepack
ENV COREPACK_ENABLE_AUTO_PIN=0
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

# --- Dependencies stage ---
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* .npmrc* ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# --- Builder stage ---
FROM deps AS builder
COPY . .

# Set environment for production build
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

# --- Runner stage (minimal image size) ---
FROM node:22.23.5-alpine3.25 AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Don't run production app as root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Automatically leverage standalone output traces (reduce image size to ~100MB)
# Requires `output: 'standalone'` in next.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
