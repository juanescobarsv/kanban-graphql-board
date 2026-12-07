// Regenerate docs/demo.gif and docs/screenshots/*.png from the production build.
// The GraphQL API and all third-party hosts are intercepted (see e2e/mockApi.ts), so the capture is deterministic.
import { spawn, execSync } from "node:child_process";
import { writeFileSync, statSync, mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import gifenc from "gifenc";
import pngjs from "pngjs";
import { mockApi } from "../e2e/mockApi.ts";

const { GIFEncoder, quantize, applyPalette } = gifenc;
const { PNG } = pngjs;
const PORT = 4174;
const W = 1560;
const H = 700;
const MAX_BYTES = 3 * 1024 * 1024;

execSync("npm run build", {
	stdio: "inherit",
	env: {
		...process.env,
		VITE_LIVE_API: "true",
		VITE_GRAPHQL_API_URI: "http://api.test.invalid/graphql",
	},
});
const server = spawn(
	"npx",
	["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
	{ stdio: "ignore" },
);

const waitForServer = async () => {
	for (let i = 0; i < 60; i++) {
		try {
			if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) return;
		} catch {
			/* not up yet */
		}
		await new Promise((r) => setTimeout(r, 500));
	}
	throw new Error("preview server did not start");
};

const frames = [];
try {
	await waitForServer();
	const browser = await chromium.launch();
	const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
	const api = await mockApi(page);
	await page.goto(`http://127.0.0.1:${PORT}/`);
	await page.getByRole("heading", { name: "TODO (01)" }).waitFor();
	await page.addStyleTag({ content: "*{caret-color:transparent!important}" });

	const snap = async (delay, file) => {
		const buf = await page.screenshot();
		if (file) {
			mkdirSync("docs/screenshots", { recursive: true });
			writeFileSync(file, buf);
		}
		frames.push({ png: PNG.sync.read(buf), delay });
	};

	await snap(1500, "docs/screenshots/board.png");
	const search = page.getByPlaceholder("Search");
	await search.pressSequentially("fl", { delay: 30 });
	await snap(500);
	await search.pressSequentially("aky", { delay: 30 });
	await page.getByText("Set up CI pipeline").waitFor({ state: "detached" });
	await snap(1300);
	await search.fill("");
	await page.getByText("Set up CI pipeline").waitFor();
	await snap(500);
	await page.getByRole("button", { name: "Add task" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.waitFor();
	await page.waitForTimeout(300);
	await snap(700);
	await dialog
		.getByPlaceholder("Task name")
		.pressSequentially("Write the release notes", { delay: 10 });
	await snap(1400, "docs/screenshots/new-task.png");
	await dialog.getByRole("button", { name: "Create" }).click();
	await page.locator(".card__title", { hasText: "Write the release notes" }).waitFor();
	await page.waitForTimeout(500);
	await snap(2000);
	if (api.blocked.length)
		throw new Error(`unexpected external requests: ${api.blocked.join(", ")}`);
	await browser.close();
} finally {
	server.kill();
}

const gif = GIFEncoder();
for (const { png, delay } of frames) {
	const palette = quantize(png.data, 256);
	gif.writeFrame(applyPalette(png.data, palette), W, H, { palette, delay });
}
gif.finish();
const bytes = gif.bytes();
const seconds = frames.reduce((s, f) => s + f.delay, 0) / 1000;
if (bytes.length > MAX_BYTES || seconds > 10)
	throw new Error(`GIF too large: ${bytes.length} bytes, ${seconds}s`);
writeFileSync("docs/demo.gif", bytes);
console.log(
	`docs/demo.gif ${(bytes.length / 1024).toFixed(0)} kB, ${seconds}s, ${frames.length} frames (${statSync("docs/demo.gif").size} bytes)`,
);
