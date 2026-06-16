#!/usr/bin/env sh

set -e

scriptdir="$PWD/workspaces/ui";

NODE_ENV=production API_URL=http://localhost:4000 npx webpack --config $scriptdir/webpack.config.ts
