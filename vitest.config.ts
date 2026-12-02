import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
	plugins: [react()],
	resolve: { alias: { "@": "/src" } },
	test: {
		environment: "jsdom",
		setupFiles: ["./src/test/setup.ts"],
		include: ["src/**/*.test.{ts,tsx}"],
		css: false,
		coverage: {
			provider: "v8",
			reporter: ["text", "json-summary", "html"],
			// Code that has logic. Pure presentation (icons, sass-only wrappers) and generated code are excluded.
			include: [
				"src/utils/**",
				"src/components/dashboard/**",
				"src/components/AppErrorBoundary.tsx",
				"src/components/AppPages.tsx",
				"src/components/modals-popovers/NewTask.tsx",
				"src/components/modals-popovers/FilterPanel.tsx",
				"src/components/sidebar-topbar/TopBar.tsx",
			],
			exclude: ["src/**/*.test.{ts,tsx}"],
			thresholds: { lines: 80, statements: 80, functions: 80, branches: 70 },
		},
	},
});
