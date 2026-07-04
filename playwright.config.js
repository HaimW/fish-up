// @ts-check
const { defineConfig } = require('@playwright/test');

/**
 * The game is a single static file loaded over file://, so no web server is
 * needed. Tests stub the two external calls (Tailwind CDN + Wikipedia API)
 * with page.route so the suite is fully hermetic and deterministic.
 *
 * PW_EXECUTABLE_PATH lets a local machine point at an already-installed
 * Chromium; in CI it is unset and Playwright uses the browser it installs.
 */
module.exports = defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  use: {
    launchOptions: process.env.PW_EXECUTABLE_PATH
      ? { executablePath: process.env.PW_EXECUTABLE_PATH }
      : {},
  },
});
