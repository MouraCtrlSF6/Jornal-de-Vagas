import { defineConfig, devices } from '@playwright/test';
import { launchOptions } from './src/runtime.js';

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: { trace: 'retain-on-failure', headless: false, launchOptions: { ...launchOptions(), proxy: undefined } },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
