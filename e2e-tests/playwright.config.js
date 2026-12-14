import { defineConfig, devices } from "@playwright/test";

for (const k of ["HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy", "ALL_PROXY", "all_proxy"]) {
  delete process.env[k];
}
process.env.NO_PROXY = "localhost,127.0.0.1";

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";
const slowMo = Number(process.env.SLOWMO || 0);

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  expect: { timeout: 6_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["json", { outputFile: "playwright-results.json" }],
  ],

  use: {
    baseURL: FRONTEND_URL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "retain-on-failure",
    launchOptions: { slowMo },
    viewport: { width: 1280, height: 720 },
  },

  projects: [
    {
      name: "api",
      testMatch: "modules/**/*.api.spec.js",
      use: { baseURL: BACKEND_URL },
    },
    {
      name: "chromium",
      testMatch: "modules/**/*.ui.spec.js",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "e2e-chromium",
      testMatch: "e2e/**/*.e2e.spec.js",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "e2e-firefox",
      testMatch: "e2e/**/*.e2e.spec.js",
      use: { ...devices["Desktop Firefox"], launchOptions: { slowMo, firefoxUserPrefs: { "network.proxy.type": 0 } } },
    },
    {
      name: "e2e-webkit",
      testMatch: "e2e/**/*.e2e.spec.js",
      use: { ...devices["Desktop Safari"] },
    },
  ],
});
