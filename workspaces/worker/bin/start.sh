#!/usr/bin/env sh

set -e

scriptdir="$PWD/workspaces/worker";

NODE_ENV=production TEMPORAL_WORKFLOWS_PATH=$scriptdir/workflows.ts tsx $scriptdir/index.ts
