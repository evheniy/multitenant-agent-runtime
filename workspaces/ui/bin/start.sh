#!/usr/bin/env sh

set -e

scriptdir="$PWD/workspaces/ui";

API_URL=http://localhost:4000 npx webpack serve --open --config $scriptdir/webpack.config.ts

