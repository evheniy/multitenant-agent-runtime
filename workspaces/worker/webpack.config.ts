import { path } from '@vyriy/path';
import { external, ssr } from '@vyriy/webpack-config';

export default ssr(
  {
    index: '@w/worker',
    workflows: path('workspaces', 'worker', 'workflows.ts'),
  },
  {
    path: path('dist', 'worker'),
    filename: '[name].js',
    library: { type: 'commonjs2' },
  },
  (config) => ({
    ...config,
    externals: [external({ allowlist: [/^@p/, /^@w/, /^@vyriy/] })],
  }),
);
