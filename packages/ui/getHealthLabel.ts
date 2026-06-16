import type { HealthState } from './types.js';

export const getHealthLabel = (health: HealthState): string => {
  if (health === 'loading') {
    return 'checking...';
  }

  if (health === 'ok') {
    return 'online';
  }

  return 'unavailable';
};
