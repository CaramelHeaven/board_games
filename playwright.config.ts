import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests run against the production build, served by `vite preview`
 * under the same /board_games/ base the site has on GitHub Pages. They are not
 * part of CI; run them with `npm run test:e2e`, which builds first.
 */
const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${String(PORT)}/board_games/`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx vite preview --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}/board_games/`,
    reuseExistingServer: !process.env.CI,
  },
});
