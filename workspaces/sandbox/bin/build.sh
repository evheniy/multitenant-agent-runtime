#!/usr/bin/env sh

set -e

scriptdir="$PWD/workspaces/sandbox";

NODE_ENV=production npx webpack --config $scriptdir/webpack.config.ts
