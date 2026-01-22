#!/bin/sh

set -eu

echo "[migrator] Running Prisma db push..."

EXTRA_FLAGS=""
if [ "${PRISMA_ACCEPT_DATA_LOSS:-0}" = "1" ]; then
	EXTRA_FLAGS="--accept-data-loss"
fi

./node_modules/.bin/prisma db push $EXTRA_FLAGS

echo "[migrator] Prisma db push completed."
