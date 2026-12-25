#!/usr/bin/env bash
set -euo pipefail

npx tsc --noEmit
NODE_ENV=production npx next build
git checkout main
git add .
git commit -m "feat(dashboards,seo,data): add admin/employee/customer dashboards, JSON data files, metadata, favicon, and hover polish"
git push -u origin main
