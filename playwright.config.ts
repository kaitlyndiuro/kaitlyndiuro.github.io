import { defineConfig } from '@playwright/test';

/*
 * Phone, tablet and desktop widths, plus 420px, where the hero buttons change from
 * stacked to side by side.
 */
const widths = [360, 402, 420, 768, 1280];

export default defineConfig({
  testDir: './e2e',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}-{projectName}{ext}',
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'http://localhost:4173',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    // Optional: point at a specific Chromium build (used in the cloud sandbox).
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
  // Allow 0.1% of pixels to differ, so tiny rendering differences don't fail the test.
  expect: { toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.001 } },
  projects: widths.map((width) => ({
    name: `w${width}`,
    use: { browserName: 'chromium', viewport: { width, height: 900 } },
  })),
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
