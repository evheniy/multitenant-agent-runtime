import type {} from 'webpack-dev-server';
import { EnvironmentPlugin } from 'webpack';

import { csr, html } from '@vyriy/webpack-config';
import { path } from '@vyriy/path';

export default csr(
  '@w/ui',
  {
    path: path('dist', 'ui'),
    filename: 'index.js',
  },
  (config) => ({
    ...config,
    devServer: {
      ...config.devServer,
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: 'all',
      historyApiFallback: true,
    },
    plugins: [
      ...(config.plugins ?? []),
      new EnvironmentPlugin(['API_URL']),
      html({
        title: '<title>Multi-tenant Agent Runtime PoC</title>',
        body: '<div id="root"></div>',
      }),
    ],
  }),
);
