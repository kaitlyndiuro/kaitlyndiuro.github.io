const transform = { '\\.(tsx?|mjs|css)$': '<rootDir>/jest-transform.cjs' };

export default {
  // Coverage counts the site and Worker code, but not the tests or their setup.
  collectCoverageFrom: [
    '{src,analytics}/**/*.{ts,tsx,mjs}',
    '!**/*.test.*',
    '!**/*.d.ts',
    '!src/test-setup.ts',
  ],
  // Print the results without writing any report files.
  coverageReporters: ['text'],
  // Fail if anything isn't tested.
  coverageThreshold: {
    global: { statements: 100, branches: 100, functions: 100, lines: 100 },
  },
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
