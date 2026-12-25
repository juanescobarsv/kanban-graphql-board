import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const LOGIN = "Design the login screen";
const card = (page: Page, title: string) => page.locator(".cards-column .card", { hasText: title });

// react-datepicker names the cell "27" "Choose Sunday, December 27th, 2026".
const DAY_NAMES = /^label-content-name-mismatch: .*react-datepicker__day/;

/** Every axe rule, best practices and target size included, as "rule: element" lines. */
const violations = async (page: Page) => {
	// Colours are read mid-fade otherwise.
	await page.evaluate(() =>
		Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
	);
	const results = await new AxeBuilder({ page })
		.options({ rules: { "target-size": { enabled: true } } })
		.analyze();
	return results.violations
		.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.target.join(" ")}`))
		.filter((line) => !DAY_NAMES.test(line));
};

test.beforeEach(async ({ page }) => {
	// Avatars are the only third-party requests.
	await page.route(/robohash|placehold/, (route) => route.abort());
});

for (const theme of ["dark", "light"]) {
	for (const width of [1440, 390]) {
		test(`axe finds nothing in the ${theme} theme at ${width}px`, async ({ page }) => {
			test.setTimeout(90_000);
			await page.addInitScript((value) => localStorage.setItem("kanban-theme", value), theme);
			await page.setViewportSize({ width, height: 900 });
			const check = async (state: string) => expect.soft(await violations(page), state).toEqual([]);

			await page.goto("/");
			await expect(card(page, LOGIN)).toBeVisible();
			await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
			await check("board");

			await card(page, LOGIN).getByRole("button", { name: "More options for task" }).click();
			await expect(page.getByRole("dialog")).toBeVisible();
			await check("card menu");
			await page.getByRole("button", { name: "Edit" }).click();
			await expect(page.getByRole("dialog", { name: "Edit Task" })).toBeVisible();
			await check("edit task");
			const options = page.locator(".task-modal-options .option-button");
			for (let i = 0; i < (await options.count()); i++) {
				await options.nth(i).click();
				await expect(page.getByRole("dialog")).toHaveCount(2);
				await check(`task option ${i + 1}`);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(1);
			}
			await page.keyboard.press("Escape");

			await page.getByRole("button", { name: "Open filters" }).click();
			await expect(page.getByRole("dialog", { name: "Filter Tasks" })).toBeVisible();
			await check("filters");
			await page.keyboard.press("Escape");

			await page.locator(".top-navigation-bar .avatar").click();
			await expect(page.getByRole("dialog")).toBeVisible();
			await check("user profile");
			await page.keyboard.press("Escape");

			await page.getByRole("button", { name: "Table view" }).click();
			await expect(page.getByRole("table")).toBeVisible();
			await check("table");

			await page.goto("/nope");
			await expect(page.getByText("Page Not Found")).toBeVisible();
			await check("404 page");
		});
	}
}

test("closing a dialog returns focus to the control that opened it", async ({ page }) => {
	await page.goto("/");
	const closesBackTo = async (name: string) => {
		await expect(page.getByRole("dialog", { name })).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(page.getByRole("dialog")).toHaveCount(0);
	};
	// Twice: the first opening also downloads the dialog's code.
	for (let round = 0; round < 2; round++) {
		const add = page.getByRole("button", { name: "Add task" });
		await add.focus();
		await page.keyboard.press("Enter");
		await closesBackTo("Create New Task");
		await expect(add).toBeFocused();

		const filters = page.getByRole("button", { name: "Open filters" });
		await filters.focus();
		await page.keyboard.press("Enter");
		await closesBackTo("Filter Tasks");
		await expect(filters).toBeFocused();

		const menu = card(page, LOGIN).getByRole("button", { name: "More options for task" });
		await menu.focus();
		await page.keyboard.press("Enter");
		await page.getByRole("button", { name: "Edit" }).focus();
		await page.keyboard.press("Enter");
		await closesBackTo("Edit Task");
		await expect(menu).toBeFocused();
	}
});

test("deleting a card by keyboard moves focus to its column heading", async ({ page }) => {
	page.on("dialog", (dialog) => void dialog.accept());
	await page.goto("/");
	await card(page, LOGIN).getByRole("button", { name: "More options for task" }).focus();
	await page.keyboard.press("Enter");
	await page.getByRole("button", { name: "Delete" }).focus();
	await page.keyboard.press("Enter");
	await expect(card(page, LOGIN)).toHaveCount(0);
	await expect(page.getByRole("heading", { name: "BACKLOG (01)" })).toBeFocused();
});

test("the search field shows where focus is", async ({ page }) => {
	await page.goto("/");
	const box = page.locator(".top-navigation-bar__search-container");
	const outline = () => box.evaluate((el) => getComputedStyle(el).outlineStyle);
	expect(await outline()).toBe("none");
	await page.getByLabel("Search tasks").focus();
	expect(await outline()).toBe("solid");
});

test("a card has two Tab stops, its drag handle and its menu, and the profile opens with Enter", async ({
	page,
}) => {
	await page.goto("/");
	await card(page, LOGIN)
		.getByRole("button", { name: `Move ${LOGIN}` })
		.focus();
	await page.keyboard.press("Tab");
	await expect(
		card(page, LOGIN).getByRole("button", { name: "More options for task" }),
	).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(card(page, "Audit third-party licenses").getByRole("button").first()).toBeFocused();

	await page.getByRole("button", { name: "User profile" }).focus();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("dialog", { name: "User profile" })).toBeVisible();
});

test("robots.txt is a text file, not the app", async ({ request }) => {
	expect(await (await request.get("/robots.txt")).text()).toMatch(/^User-agent: \*/);
});
