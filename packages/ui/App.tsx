import { useEffect, useState } from 'react';

import { checkApiHealth } from './checkApiHealth.js';
import { createServiceLinks } from './createServiceLinks.js';
import { getHealthLabel } from './getHealthLabel.js';
import type { HealthState, ServiceLink } from './types.js';

export type AppProps = {
  apiUrl?: string;
  checkHealth?: (apiUrl: string) => Promise<void>;
  serviceLinks?: readonly ServiceLink[];
};

const defaultApiUrl = 'http://localhost:4000';

export const App = ({ apiUrl = defaultApiUrl, checkHealth = checkApiHealth, serviceLinks }: AppProps) => {
  const [health, setHealth] = useState<HealthState>('loading');
  const resolvedApiUrl = apiUrl ?? defaultApiUrl;
  const resolvedServiceLinks = serviceLinks ?? createServiceLinks(resolvedApiUrl);

  useEffect(() => {
    void checkHealth(resolvedApiUrl).then(
      () => setHealth('ok'),
      () => setHealth('error'),
    );
  }, [resolvedApiUrl, checkHealth]);

  const healthLabel = getHealthLabel(health);

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '40rem',
        margin: '4rem auto',
        padding: '0 1.5rem',
        lineHeight: 1.5,
      }}
    >
      <h1>Multi-tenant Agent Runtime PoC</h1>
      <p>
        API status: <strong>{healthLabel}</strong> (<code>{resolvedApiUrl}/healthcheck</code>)
      </p>

      <h2>Local services</h2>
      <ul>
        {resolvedServiceLinks.map((link) => (
          <li key={link.href}>
            <a href={link.href} target="_blank" rel="noreferrer">
              {link.label}
            </a>
          </li>
        ))}
      </ul>

      <p>This is a local PoC foundation. The flows below are not implemented yet.</p>
    </main>
  );
};
