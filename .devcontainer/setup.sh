#!/usr/bin/env bash
# Runs once when the Codespace is created: env file + install + build.
set -e
if [ ! -f server/.env ]; then
  cat > server/.env <<ENV
PORT=5000
MONGO_URI=mongodb://localhost:27017/canteenq
JWT_ACCESS_SECRET=$(openssl rand -hex 32)
JWT_REFRESH_SECRET=$(openssl rand -hex 32)
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d
SEED_DEMO=true
ENV
  echo "Created server/.env"
fi
npm run build
