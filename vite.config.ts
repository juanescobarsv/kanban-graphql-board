import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
	plugins: [react()],

	resolve: {
		alias: {
			"@": "/src",
		},
	},

	build: {
		chunkSizeWarningLimit: 1000,
		rollupOptions: {
			output: {
				// Stable vendor libraries get their own chunks so they cache independently of app code.
				manualChunks(id: string) {
					// Rollup's CommonJS interop helpers must live in the base chunk to avoid import cycles.
					if (id.includes("commonjsHelpers")) return "vendor-react";
					if (!id.includes("node_modules")) return undefined;
					if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(id))
						return "vendor-react";
					if (
						/node_modules\/(@apollo|graphql|graphql-tag|zen-observable-ts|rxjs|optimism|@wry|ts-invariant)\//.test(
							id,
						)
					)
						return "vendor-apollo";
					if (
						/node_modules\/(@radix-ui|radix-ui|@floating-ui|react-remove-scroll|aria-hidden)/.test(
							id,
						)
					)
						return "vendor-radix";
					if (id.includes("node_modules/@dnd-kit/")) return "vendor-dnd";
					return undefined;
				},
			},
		},
	},
});
