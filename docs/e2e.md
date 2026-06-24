# Playwright Smoke and E2E Tests

The Playwright tests are a small regression layer for the local demo. They
assume the stack is already running and verify that the existing cockpit still
loads, the new Agent Registry UI works, and the tenant-scoped agent API behaves
independently of the browser.

Start the stack in one terminal:

```bash
yarn start
```

Install browser binaries when needed:

```bash
yarn playwright install
```

Run the smoke/e2e suite from another terminal:

```bash
yarn e2e
```

Useful variants:

```bash
yarn e2e:headed
yarn e2e:ui
E2E_UI_URL=http://localhost:3000 E2E_API_URL=http://localhost:4000 yarn e2e
```

Coverage is intentionally focused:

- `e2e/smoke.spec.ts` checks that the original cockpit renders, tenant tabs are
  present, run creation UI is still available, and the API health check reaches
  `online`.
- `e2e/agents.spec.ts` creates an agent through the UI, verifies initial
  `unknown` status, opens details, archives the agent, and checks status polling
  after the internal heartbeat endpoint reports `running` and `idle`.
- `e2e/api.spec.ts` checks health, create/list/get isolation, status reporting,
  computed status, and archive behavior through the API.

The Playwright config does not start Docker Compose automatically. Keep this
manual for now so failures clearly separate "stack did not start" from "user
flow regressed".
