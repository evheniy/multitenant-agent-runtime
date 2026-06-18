import baseConfig from '@vyriy/jest-config';

export default {
  ...baseConfig,
  coveragePathIgnorePatterns: [
    ...(baseConfig.coveragePathIgnorePatterns ?? []),
    '/workspaces/sandbox/cli.ts',
  ],
};
