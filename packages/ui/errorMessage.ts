/** Extract a human-readable message from an unknown thrown value. */
export const errorMessage = (error: unknown, fallback = 'Something went wrong'): string => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === 'string' && error) {
    return error;
  }

  return fallback;
};
