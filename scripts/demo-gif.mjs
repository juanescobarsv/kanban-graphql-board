// Regenerate docs/demo.gif and docs/screenshots/*.png from the demo build, the same one visitors see.
// Nothing is intercepted: tasks come from src/services/demoApi.ts and avatars from robohash.org.
import { spawn, execSync } from "node:child_process";
import { writeFileSync, statSync, mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import gifenc from "gifenc";
import pngjs from "pngjs";

const { GIFEncoder, quantize, applyPalette } = gifenc;
const { PNG } = pngjs;
const PORT = Number(process.env.DEMO_PORT ?? 4174);
const W = 1560;
const H = 700;
const MAX_BYTES = 3 * 1024 * 1024;

execSync("npx vite build --outDir dist-demo", {
	stdio: "inherit",
	env: { ...process.env, VITE_LIVE_API: "" },
});
const server = spawn(
	"npx",
	[
		"vite",
		"preview",
		"--outDir",
		"dist-demo",
		"--host",
		"127.0.0.1",
		"--port",
		String(PORT),
		"--strictPort",
	],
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
	await page.goto(`http://127.0.0.1:${PORT}/`);
	await page.getByRole("heading", { name: "TODO (02)" }).waitFor();
	await page.waitForLoadState("networkidle");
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
	await page.getByText("Set up the CI pipeline").waitFor({ state: "detached" });
	await snap(1300);
	await search.fill("");
	await page.getByText("Set up the CI pipeline").waitFor();
	await snap(500);

	const card = page.locator(".cards-column .card", { hasText: "Set up the CI pipeline" });
	const target = page.locator(".cards-column .card", { hasText: "Fix flaky sync test" });
	const from = await card.boundingBox();
	const to = await target.boundingBox();
	const grab = { x: 60, y: 40 };
	await page.mouse.move(from.x + grab.x, from.y + grab.y);
	await page.mouse.down();
	await page.mouse.move((from.x + to.x) / 2 + grab.x, from.y + grab.y - 20, { steps: 10 });
	await page.waitForTimeout(100);
	await snap(700);
	await page.mouse.move(to.x + grab.x, to.y + grab.y - 20, { steps: 10 });
	await page.mouse.up();
	await page.getByRole("heading", { name: "IN PROGRESS (03)" }).waitFor();
	await page.waitForTimeout(300);
	await snap(1300);

	await page.getByRole("button", { name: "Add task" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.waitFor();
	await page.waitForTimeout(300);
	await snap(700);
	await dialog.getByPlaceholder("Task name").pressSequentially("Try the demo board", { delay: 10 });
	await snap(1400, "docs/screenshots/new-task.png");
	await dialog.getByRole("button", { name: "Estimate" }).click();
	await page.getByRole("button", { name: "2 Points" }).click();
	await dialog.getByRole("button", { name: "Due date" }).click();
	await page.getByText("Today", { exact: true }).click();
	await dialog.getByRole("button", { name: "Create" }).click();
	await page.locator(".card__title", { hasText: "Try the demo board" }).waitFor();
	await page.waitForTimeout(500);
	await snap(1800);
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
