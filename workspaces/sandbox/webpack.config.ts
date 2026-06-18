import { path } from '@vyriy/path';
import { external, ssr } from '@vyriy/webpack-config';

export default ssr(
  {
    index: '@w/sandbox',
    cli: path('workspaces', 'sandbox', 'cli.ts'),
  },
  {
    path: path('dist', 'sandbox'),
    filename: '[name].js',
    library: { type: 'commonjs2' },
  },
  (config) => ({
    ...config,
    externals: [external({ allowlist: [/^@w/, /^@vyriy/] })],
  }),
);
