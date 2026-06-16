import type { ServiceLink } from './types.js';

/** Builds the local service links shown in the cockpit for the given API URL. */
export const createServiceLinks = (apiUrl: string): ServiceLink[] => [
  { label: 'API', href: apiUrl },
  { label: 'API health', href: `${apiUrl}/healthcheck` },
  { label: 'Temporal UI', href: 'http://localhost:8233' },
  { label: 'pgAdmin', href: 'http://localhost:5050' },
  { label: 'Storybook / docs', href: 'http://localhost:6006' },
];
