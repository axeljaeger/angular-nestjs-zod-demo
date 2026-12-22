import { defineConfig, devices } from '@playwright/test';

const port = process.env['E2E_PORT'] ?? '3100';
const executablePath = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE'];

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results',
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
  // The real compiled backend serves the real compiled frontend.
  webServer: {
    command: 'node ../../apps/backend/dist/main.js',
    url: `http://127.0.0.1:${port}/api/health`,
    env: { PORT: port },
  },
});
