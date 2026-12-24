import { defineConfig, devices } from "@playwright/test";

// E2E_PORT moves both preview servers when 4173 and 4174 are taken.
const PORT = Number(process.env.E2E_PORT ?? 4173);
const DEMO_PORT = PORT + 1;

export default defineConfig({
	testDir: "./e2e",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: [["list"]],
	use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
	projects: [
		{ name: "chromium", testIgnore: /demo.*\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
		{
			// The build a visitor sees: no API URL, so the board runs on the in-browser demo API.
			name: "demo",
			testMatch: /demo.*\.spec\.ts/,
			use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${DEMO_PORT}` },
		},
	],
	webServer: [
		{
			command: `VITE_LIVE_API= npx vite build --outDir dist-demo && npx vite preview --outDir dist-demo --host 127.0.0.1 --port ${DEMO_PORT} --strictPort`,
			url: `http://127.0.0.1:${DEMO_PORT}`,
			reuseExistingServer: !process.env.CI,
			timeout: 180_000,
		},
		{
			// Production build; the API URL points at a host the tests intercept, so the live API is never called.
			command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
			url: `http://127.0.0.1:${PORT}`,
			reuseExistingServer: !process.env.CI,
			timeout: 180_000,
			env: { VITE_LIVE_API: "true", VITE_GRAPHQL_API_URI: "http://api.test.invalid/graphql" },
		},
	],
});
