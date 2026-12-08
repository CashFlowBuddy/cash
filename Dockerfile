# Base image (Debian/glibc so the traced sharp binaries match the distroless
# runtime below; Alpine/musl would break them).
FROM node:22-bookworm-slim AS base

WORKDIR /app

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

# --- Runner stage (minimal distroless image, no shell, no package manager) ---
FROM gcr.io/distroless/nodejs22-debian12 AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Automatically leverage standalone output traces (reduce image size to ~100MB)
# Requires `output: 'standalone'` in next.config.ts
COPY --from=builder --chown=nonroot:nonroot /app/.next/standalone ./
COPY --from=builder --chown=nonroot:nonroot /app/.next/static ./.next/static

# Don't run production app as root user
USER nonroot

EXPOSE 3000

# Distroless' entrypoint is node, so no "node" prefix here.
CMD ["server.js"]
