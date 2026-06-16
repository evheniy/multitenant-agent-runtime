# REST API

Calm cloud-ready application API workspace.

This workspace starts a small HTTP API with `@vyriy/server`, adapts the router
through `@vyriy/handler`, and documents the available endpoints with an
OpenAPI document rendered by Scalar.

## Routes

| Method | Path            | Description                                       |
| ------ | --------------- | ------------------------------------------------- |
| `GET`  | `/`             | Serves the Scalar API reference UI.               |
| `GET`  | `/openapi.json` | Returns the OpenAPI 3.0 document for the API.     |
| `GET`  | `/api/test`     | Returns a JSON test response: `{ "test": "ok" }`. |

Unknown routes return a `404` JSON response.

## Local development

Start the API from the repository root:

```bash
yarn start:api
```

The server listens on `PORT` through `@vyriy/server`; when `PORT` is not set,
the default port is `3000`.

After the server starts, open:

- `http://localhost:3000/` for the API reference UI.
- `http://localhost:3000/openapi.json` for the raw OpenAPI document.
- `http://localhost:3000/api/test` for the test endpoint.

## Validation

Run the API test suite:

```bash
yarn jest workspaces/api --runInBand --coverage=false
```

Run the full repository checks:

```bash
yarn check
```

## Build

Build the API bundle from the repository root:

```bash
yarn build:api
```

The build writes a CommonJS server bundle to `dist/api/index.js` and copies a
runtime `package.json` into `dist/api`.

## Implementation notes

- `index.ts` owns the router, OpenAPI document, Scalar UI route, and server
  startup.
- `index.test.ts` mocks the server adapter, loads `index.ts`, and validates the
  registered route behavior.
- `doc.mdx` imports this README so the same documentation appears in Storybook
  under `Workspaces/API`.
