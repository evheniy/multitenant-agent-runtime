# @w/sandbox

TypeScript entrypoint for the local no-network agent sandbox image.

The Temporal worker never imports this runtime directly. It launches the built
image through `DockerSandboxRunner` or `GVisorSandboxRunner`, mounting explicit
input and output directories. The sandbox reads `/sandbox/input/input.json` and
writes `/sandbox/output/output.json`.

## Structure

```txt
index.ts           # testable sandbox input/output logic
cli.ts             # container process entrypoint
types.ts           # sandbox input/output contract
webpack.config.ts  # SSR bundle for library and CLI entrypoints
bin/build.sh       # production bundle command
Dockerfile         # multi-stage image build
doc.mdx            # Storybook wrapper for this README
```

## Build

```bash
yarn build:sandbox
```

The build writes `dist/sandbox/index.js` and `dist/sandbox/cli.js`.

## Docker Image

The Dockerfile uses two stages:

1. `build`: installs the workspace and bundles `@w/sandbox` with Webpack.
2. `runtime`: copies only `dist/sandbox/cli.js` into `node:24-alpine`.

Docker Compose tags the image as `agent-sandbox:local`.
