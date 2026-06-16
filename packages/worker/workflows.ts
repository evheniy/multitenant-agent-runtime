import { proxyActivities } from '@temporalio/workflow';

import type * as activities from './activities.js';
import type { PlaceholderInput, PlaceholderResult } from './types.js';

const { placeholderActivity } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

/**
 * Placeholder workflow for the PoC foundation.
 *
 * It simply calls the placeholder activity and returns its result.
 *
 * TODO: implement the real `agentRunWorkflow`:
 *       - tenant-scoped run state
 *       - human-in-the-loop approval via a Temporal signal
 *       - calling the isolated agent runner through activities
 */
export const placeholderWorkflow = async (input: PlaceholderInput): Promise<PlaceholderResult> => {
  const result: PlaceholderResult = await placeholderActivity(input);

  return result;
};
