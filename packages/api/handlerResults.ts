import type { HandlerResult } from './types.js';

export const json = (payload: unknown, statusCode?: number): HandlerResult => ({
  body: JSON.stringify(payload),
  ...(statusCode === undefined ? {} : { statusCode }),
});

export const badRequest = (message: string): HandlerResult => json({ message }, 400);

export const notFound = (): HandlerResult => json({ message: 'Not Found' }, 404);
