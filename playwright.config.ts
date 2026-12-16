import { defineConfig, devices } from "@playwright/test";

/*
 * E2E runs against the production build (the standalone server), not the dev server:
 * rewrites, redirects, caching and streaming behave differently in dev.
 *
 * The app talks to a local replica of jsonplaceholder (e2e/mock-api) with a snapshot of its real
 * data, so the suite does not depend on a third-party service being up.
 *
 *   npm run build && npm run test:e2e                  # starts the replica and the app
 *   E2E_BASE_URL=http://localhost:3000 npm run test:e2e   # against a running server, e.g. Docker
 *   PW_CHANNEL=chrome npm run test:e2e                 # use the installed Google Chrome
 */

const port = Number(process.env.E2E_PORT ?? 3399);
const mockApiPort = Number(process.env.MOCK_API_PORT ?? 4010);
const externalBaseUrl = process.env.E2E_BASE_URL;
const baseURL = externalBaseUrl ?? `http://127.0.0.1:${port}`;
const channel = process.env.PW_CHANNEL || undefined;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel },
      testIgnore: /no-js\.spec\.ts/,
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], channel },
      testMatch: /feed\.spec\.ts/,
    },
    {
      // Reading and "Show More" (a plain link) must work without JavaScript.
      name: "no-js",
      use: { ...devices["Desktop Chrome"], channel, javaScriptEnabled: false },
      testMatch: /no-js\.spec\.ts/,
    },
  ],
  webServer: externalBaseUrl
    ? undefined
    : [
        {
          command: "node e2e/mock-api/server.mjs",
          url: `http://127.0.0.1:${mockApiPort}/posts/1`,
          env: { MOCK_API_PORT: String(mockApiPort) },
          reuseExistingServer: !process.env.CI,
          timeout: 10_000,
        },
        {
          // The standalone server, as in the Docker image.
          command: "npm run start",
          url: `${baseURL}/api/health`,
          env: {
            PORT: String(port),
            HOSTNAME: "127.0.0.1",
            JSONPLACEHOLDER_URL: `http://127.0.0.1:${mockApiPort}`,
          },
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
      ],
});
