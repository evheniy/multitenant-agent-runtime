import baseConfig from '@vyriy/jest-config';

export default {
  ...baseConfig,
  testPathIgnorePatterns: [
    ...(baseConfig.testPathIgnorePatterns ?? []),
    '/e2e/',
  ],
  coveragePathIgnorePatterns: [
    ...(baseConfig.coveragePathIgnorePatterns ?? []),
    '/workspaces/sandbox/cli.ts',
  ],
};
