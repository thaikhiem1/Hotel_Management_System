import { defineConfig, devices } from "@playwright/test";

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";
const slowMo = Number(process.env.SLOWMO || 0);

export default defineConfig({
  testDir: "./tests/modules",
  timeout: 60_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],

  // ====== GHI LẠI THAO TÁC ======
  use: {
    baseURL: FRONTEND_URL,
    video: "on",
    trace: "on",
    screenshot: "on",
    launchOptions: { slowMo },
    viewport: { width: 1280, height: 720 },
  },

  projects: [
    {
      name: "chromium",
      testMatch: "**/*.ui.spec.js",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      testMatch: "**/*.ui.spec.js",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testMatch: "**/*.ui.spec.js",
      use: { ...devices["Desktop Safari"] },
    },

    {
      name: "e2e-chromium",
      testMatch: "**/*.e2e.spec.js",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "e2e-firefox",
      testMatch: "**/*.e2e.spec.js",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "e2e-webkit",
      testMatch: "**/*.e2e.spec.js",
      use: { ...devices["Desktop Safari"] },
    },

    {
      name: "api",
      testMatch: "**/*.api.spec.js",
      use: { baseURL: BACKEND_URL },
    },
  ],
});
