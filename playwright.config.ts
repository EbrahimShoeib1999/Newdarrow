import { defineConfig, chromium } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'playwright-report',
      open: 'never',
    }],
  ],
  // Use Chromium with visible mode (headless: false)
  use: {
    browserName: 'chromium',
    headless: false,
    slowMo: 500, // 500ms slow motion so I can observe interactions
    // Capture test artifacts on failure
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    // Base URL for the application
    baseURL: 'http://localhost:3007',
  },
  // Projects for different browsers - only Chromium
  projects: [
    {
      name: 'Chromium',
      use: {
        browserName: 'chromium',
        headless: false,
        slowMo: 500,
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
        baseURL: 'http://localhost:3007',
      },
    },
  ],
  // Disable analytics
  use: {
    trace: 'retain-on-startup',
  },
});