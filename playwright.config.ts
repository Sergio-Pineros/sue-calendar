import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 35000,
  use: {
    serviceWorkers: "block",
    hasTouch: true,
    isMobile: true,
    timezoneId: "America/Los_Angeles",
    launchOptions: { executablePath: process.env.SUE_BROWSER || undefined },
  },
  projects: [
    {
      name: "WebKit",
      use: {
        browserName: "webkit",
        viewport: { width: 390, height: 844 },
        launchOptions: { executablePath: undefined },
      },
    },
    { name: "Compact", use: { viewport: { width: 375, height: 667 } } },
    { name: "Tall", use: { viewport: { width: 412, height: 915 } } },
  ],
});
