import type { HealthState } from './types.js';

/** Maps a health state to its display label (`checking...`/`online`/`unavailable`). */
export const getHealthLabel = (health: HealthState): string => {
  if (health === 'loading') {
    return 'checking...';
  }

  if (health === 'ok') {
    return 'online';
  }

  return 'unavailable';
};
