/** Shorten a run id for compact display, keeping the leading segment. */
export const shortenRunId = (runId: string, length = 8): string =>
  runId.length > length ? `${runId.slice(0, length)}…` : runId;
