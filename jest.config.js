export default {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/*.test.tsx'],
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  transform: { '\\.(tsx?|css)$': '<rootDir>/jest-transform.cjs' },
};
