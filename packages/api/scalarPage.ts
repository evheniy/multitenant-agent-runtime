import { html, minify } from '@vyriy/html';

import type { ScalarPage } from './types.js';

/**
 * Serve the HTML page that renders the OpenAPI document with Scalar.
 */
export const scalarPage: ScalarPage = async () => {
  return Promise.resolve({
    headers: {
      'content-type': 'text/html; charset=utf-8',
    },
    body: minify(
      html({
        title: '<title>REST API</title>',
        meta: '<meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />',
        body: [
          '<div id="app"></div>',
          '<script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>',
          "<script>Scalar.createApiReference('#app', { url: '/openapi.json' })</script>",
        ].join(''),
      }),
    ),
  });
};
