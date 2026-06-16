import type { HandlerResult } from './types.js';

/** Serializes a payload to a JSON handler result, optionally with a status code. */
export const json = (payload: unknown, statusCode?: number): HandlerResult => ({
  body: JSON.stringify(payload),
  ...(statusCode === undefined ? {} : { statusCode }),
});

/** A `400 Bad Request` JSON result carrying the given message. */
export const badRequest = (message: string): HandlerResult => json({ message }, 400);

/** A `404 Not Found` JSON result. */
export const notFound = (): HandlerResult => json({ message: 'Not Found' }, 404);
