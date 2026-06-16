# @p/ui

Reusable React UI for the multi-tenant agent runtime PoC.

The package owns the application component and small UI helpers. The
[`@w/ui`](../../workspaces/ui/README.md) workspace is a thin browser entry point
that mounts this package and provides the Webpack runtime configuration.

## Usage

```tsx
import { App } from '@p/ui';

export const Root = () => <App apiUrl="http://localhost:4000" />;
```

## Exports

| Export                    | Description                                     |
| ------------------------- | ----------------------------------------------- |
| `App`                     | React application shell for the local PoC UI.   |
| `checkApiHealth(apiUrl)`  | Requests the configured API healthcheck route.  |
| `createServiceLinks(url)` | Creates the local service link list for the UI. |
| `getHealthLabel(health)`  | Formats a health state for display.             |

## Types

Shared types live in `types.ts` and are re-exported from the package entry:

- `HealthState` - API health state shown in the UI (`loading`, `ok`, `error`).
- `ServiceLink` - a link rendered in the local services list.

## Runtime notes

`API_URL` is inlined into the browser bundle by `@w/ui`. In Docker Compose it
therefore stays `http://localhost:4000`, because the browser runs on the host
and cannot resolve Docker-only service names such as `api`.
