import { approveTenantRun } from './approveTenantRun.js';
import { createTenantRun } from './createTenantRun.js';
import { getTenantRun } from './getTenantRun.js';
import { listTenantRuns } from './listTenantRuns.js';
import { rejectTenantRun } from './rejectTenantRun.js';
import type { CockpitApi } from './types.js';

/** Default cockpit API backed by the real `@vyriy/request` client. */
export const cockpitApi: CockpitApi = {
  listTenantRuns,
  createTenantRun,
  getTenantRun,
  approveTenantRun,
  rejectTenantRun,
};
