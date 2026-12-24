import { defineConfig, devices } from '@playwright/test';

/** Run against the packaged JAR by default; no provider hosts are needed. */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:8087', trace: 'retain-on-failure' },
  // Full Chromium avoids a macOS headless-shell compositor hang during clicks/screenshots.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium', launchOptions: { args: ['--disable-gpu'] } } }],
  reporter: 'list',
});
