# @w/ui

Thin browser entry point for the multi-tenant agent runtime PoC UI.

The reusable React logic lives in [`@p/ui`](../../packages/ui/README.md). This
workspace owns the browser mount point, Webpack configuration, and Docker image.
It mounts the package UI through `@vyriy/render` and wraps the root component
with `@vyriy/hoc`'s `withReact`. The bundle is built with the shared
`@vyriy/webpack-config` client-side preset (`csr`).

## Structure

```txt
index.tsx          # entry: wraps and renders @p/ui's <App /> into #root
webpack.config.ts  # @vyriy/webpack-config csr build configuration
bin/build.sh       # root-safe production build script
bin/start.sh       # root-safe local dev / static runtime start script
Dockerfile         # production static UI image
doc.mdx            # Storybook wrapper for this README
```

## Environment

| Variable  | Default                 | Description                            |
| --------- | ----------------------- | -------------------------------------- |
| `API_URL` | `http://localhost:4000` | Base URL of the API (inlined at build) |

## Local development

```bash
yarn dev:ui
```

Opens on [http://localhost:3000](http://localhost:3000) via `webpack serve`.

The workspace script also works directly:

```bash
yarn workspace @w/ui dev
```

## Build

```bash
yarn build:ui
```

The build writes the static assets to `dist/ui`.

## Production image

`Dockerfile` builds the static UI with `bin/build.sh`, copies `dist/ui` into the
runtime image, and serves it on port `3000` through `bin/start.sh`.

In Docker Compose, `API_URL` remains `http://localhost:4000` because it is
inlined into JavaScript that runs in the host browser. Container-to-container
traffic still uses the shared Compose network for services such as Postgres and
Temporal.
