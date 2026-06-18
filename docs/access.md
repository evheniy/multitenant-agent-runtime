# Local Access

This document describes local service URLs and demo credentials for the PoC environment.

## Services

- App UI: http://localhost:3000
- API: http://localhost:4000
- API health: http://localhost:4000/healthcheck
- Demo run API: http://localhost:4000/runs
- Demo run SSE: http://localhost:4000/runs/<runId>/stream
- Temporal UI: http://localhost:8233
- Storybook: http://localhost:6006
- pgAdmin: http://localhost:5050

## Database UI

pgAdmin is included for local inspection of demo data.

Open:

- http://localhost:5050

Login:

- Email: `admin@example.com`
- Password: `admin`

Register a server with:

- Host: `postgres`
- Port: `5432`
- Database: `app`
- Username: `app`
- Password: `app`

## Postgres

The local Postgres database is available inside the Docker network as:

- Host: `postgres`
- Port: `5432`
- Database: `app`
- Username: `app`
- Password: `app`

The database may also be exposed locally on:

- Host: `localhost`
- Port: `5432`

## Temporal

Temporal is available inside the Docker network as:

- Address: `temporal:7233`

The API and worker services join the same Docker Compose network, so they use
this service address instead of `localhost`.

Temporal UI is available in the browser at:

- http://localhost:8233

## Sandbox

Docker Compose builds the local sandbox image from:

- `workspaces/sandbox/Dockerfile`

and tags it as:

- `agent-sandbox:local`

The trusted worker container launches sibling sandbox containers through the
mounted Docker socket. The sandbox containers run with `--network none` and the
hardening flags documented in [Isolation Layer](./isolation.md).

## Notes

These credentials are for local PoC/demo usage only.
Do not use these credentials in production.
