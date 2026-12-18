#!/bin/sh
set -eu
export SOURCE_VERSION="${VERCEL_GIT_COMMIT_SHA:-${SOURCE_VERSION:-portfolio-$(date +%s)}}"
npm ci --no-audit --no-fund --ignore-scripts
for app in base26 base27; do
  (
    cd "$app"
    npx --yes bun@1.4.5 install --frozen-lockfile
    npm run build
  )
done
node assemble.mjs
