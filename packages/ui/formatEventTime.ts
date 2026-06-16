/**
 * Format an event timestamp as a readable `HH:MM:SS` clock time. Falls back to
 * the raw value when it cannot be parsed as a date.
 */
export const formatEventTime = (at: string): string => {
  const date = new Date(at);

  if (Number.isNaN(date.getTime())) {
    return at;
  }

  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};
