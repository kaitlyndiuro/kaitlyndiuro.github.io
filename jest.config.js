const transform = { '\\.(tsx?|mjs|css)$': '<rootDir>/jest-transform.cjs' };

export default {
  projects: [
    {
      displayName: 'components',
      testEnvironment: 'jsdom',
      testMatch: ['<rootDir>/src/**/*.test.tsx'],
      setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
      transform,
    },
    {
      displayName: 'analytics',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/{src,analytics}/**/*.test.mjs'],
      transform,
    },
  ],
};
