import { defineConfig, devices } from '@playwright/test';

const ONBOARDING_KEY = 'quantum-pocket.onboarding';
const CHROME_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const ONBOARDED_ORIGIN = (port) => ({
  origin: `http://127.0.0.1:${port}`,
  localStorage: [{ name: ONBOARDING_KEY, value: 'done' }],
});

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173/quantum-pocket/',
    trace: 'retain-on-failure',
    storageState: { cookies: [], origins: [ONBOARDED_ORIGIN(4173), ONBOARDED_ORIGIN(4174)] },
  },
  webServer: [
    {
      command: 'node scripts/serve.mjs 4173',
      url: 'http://127.0.0.1:4173/quantum-pocket/package.json',
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      command: 'node scripts/serve.mjs 4174 dist',
      url: 'http://127.0.0.1:4174/quantum-pocket/',
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
  projects: [
    {
      name: 'webkit-it',
      use: { ...devices['iPhone 13'], locale: 'it-IT', hasTouch: true },
    },
    {
      name: 'webkit-en',
      use: { ...devices['iPhone 13'], locale: 'en-US', hasTouch: true },
    },
    {
      name: 'chromium-it',
      use: {
        ...devices['Pixel 7'],
        locale: 'it-IT',
        hasTouch: true,
        launchOptions: { args: CHROME_ARGS },
      },
    },
    {
      name: 'chromium-en',
      use: {
        ...devices['Pixel 7'],
        locale: 'en-US',
        hasTouch: true,
        launchOptions: { args: CHROME_ARGS },
      },
    },
  ],
});
