#!/usr/bin/env sh

set -e

scriptdir="$PWD/workspaces/worker";
distdir="$PWD/dist/worker";

NODE_ENV=production npx webpack --config $scriptdir/webpack.config.ts

cp $scriptdir/package.json $distdir/package.json
npm pkg delete "type" --prefix $distdir
npm pkg delete "private" --prefix $distdir
npm install --prefix $distdir --package-lock=false --omit=dev
