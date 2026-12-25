import { expect, test, type Locator, type Page } from "@playwright/test";
import { createTask } from "./createTask";

// Tall and wide enough that dnd-kit does not auto-scroll the board during a drag.
test.use({ viewport: { width: 1600, height: 1200 } });

const column = (page: Page, name: string) =>
	page.locator(".cards-column", {
		has: page.getByRole("heading", { level: 2, name: new RegExp(`^${name} \\(`) }),
	});
const card = (page: Page, title: string) => page.locator(".cards-column .card", { hasText: title });

/** The whole board, so a lost, duplicated or misplaced card always fails the assertion. */
const board = async (page: Page) => {
	const read = async (name: string) =>
		(await column(page, name).locator(".card:not(.empty) .card__title").allTextContents()).map(
			(title) => title.trim(),
		);
	return {
		BACKLOG: await read("BACKLOG"),
		TODO: await read("TODO"),
		"IN PROGRESS": await read("IN PROGRESS"),
		DONE: await read("DONE"),
		CANCELLED: await read("CANCELLED"),
	};
};

const LOGIN = "Design the login screen";
const LICENSES = "Audit third-party licenses";
const CI = "Set up the CI pipeline";
const DARK = "Add dark mode toggle";
const SEED = {
	BACKLOG: [LOGIN, LICENSES],
	TODO: [CI, DARK],
	"IN PROGRESS": ["Fix flaky sync test", "Migrate the settings API"],
	DONE: ["Write the release notes", "Ship the onboarding flow"],
	CANCELLED: ["Drop support for the old widget"],
};

/** A real pointer drag: press, move in steps, release over the given part of the target. */
const drag = async (page: Page, title: string, target: Locator, edge: "top" | "bottom") => {
	const source = card(page, title);
	const from = (await source.locator(".card__title").boundingBox())!;
	const start = { x: from.x + 20, y: from.y + from.height / 2 };
	const grabbed = (await source.boundingBox())!;
	const to = (await target.boundingBox())!;
	// Keep the grab point, so the dragged card ends a little above or below the target card.
	const end = {
		x: to.x + (start.x - grabbed.x),
		y: to.y + (start.y - grabbed.y) + (edge === "top" ? -15 : 15),
	};
	await page.mouse.move(start.x, start.y);
	await page.mouse.down();
	await page.mouse.move(end.x, end.y, { steps: 15 });
	// The card itself follows the pointer, also over another column.
	await expect
		.poll(async () => (await page.locator(".card", { hasText: title }).last().boundingBox())?.x)
		.toBeCloseTo(to.x, 0);
	await page.mouse.up();
	await page.waitForTimeout(100); // dnd-kit swallows clicks for 50 ms after a drop
};

/**
 * The board filters on the server, so applying a filter makes the page read the demo API again.
 * What it shows afterwards is what the API stored, not local state.
 */
const filterByStatus = async (page: Page, status: string) => {
	await page.getByRole("button", { name: "Open filters" }).click();
	const panel = page.getByRole("dialog", { name: "Filter Tasks" });
	await panel.getByLabel("Status").selectOption(status);
	await panel.getByRole("button", { name: "Apply Filters" }).click();
	await expect(panel).toHaveCount(0);
};

test.beforeEach(async ({ page }) => {
	await page.goto("/");
	await expect.poll(() => board(page)).toEqual(SEED);
});

test("pointer: a card dropped in another column keeps its new status and place", async ({
	page,
}) => {
	await drag(page, LOGIN, card(page, DARK), "top");
	const moved = { ...SEED, BACKLOG: [LICENSES], TODO: [CI, LOGIN, DARK] };
	await expect.poll(() => board(page)).toEqual(moved);
	await expect(page.getByRole("heading", { name: "BACKLOG (01)" })).toBeVisible();
	await expect(page.getByRole("heading", { name: "TODO (03)" })).toBeVisible();

	const none = { BACKLOG: [], TODO: [], "IN PROGRESS": [], DONE: [], CANCELLED: [] };
	await filterByStatus(page, "TODO");
	await expect.poll(() => board(page)).toEqual({ ...none, TODO: [CI, LOGIN, DARK] });
	await filterByStatus(page, "");
	await expect.poll(() => board(page)).toEqual(moved);
});

test("pointer: reordering inside a column is saved", async ({ page }) => {
	await drag(page, CI, card(page, DARK), "bottom");
	const moved = { ...SEED, TODO: [DARK, CI] };
	await expect.poll(() => board(page)).toEqual(moved);

	await filterByStatus(page, "TODO");
	await expect(card(page, LOGIN)).toHaveCount(0);
	await filterByStatus(page, "");
	await expect.poll(() => board(page)).toEqual(moved);
});

test("keyboard: Space, arrows, Space moves and reorders cards, and both are saved", async ({
	page,
}) => {
	const press = async (title: string, arrow: string) => {
		await card(page, title)
			.getByRole("button", { name: `Move ${title}` })
			.focus();
		await page.keyboard.press("Space");
		// dnd-kit announces the target under the card, first itself and then where the arrow led.
		const announcement = page.getByText(/^Draggable item \w+ was moved over droppable area/);
		await expect(announcement).toBeVisible();
		const pickedUp = (await announcement.textContent())!;
		// The keyboard sensor starts listening for arrows in a timer that it sets on pick-up.
		await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
		await page.keyboard.press(arrow);
		await expect(announcement).not.toHaveText(pickedUp);
		await page.keyboard.press("Space");
	};

	await press(LOGIN, "ArrowRight");
	await expect.poll(async () => (await board(page)).BACKLOG).toEqual([LICENSES]);
	const afterMove = await board(page);
	expect([...afterMove.TODO].sort()).toEqual([DARK, LOGIN, CI].sort());

	await press("Fix flaky sync test", "ArrowDown");
	const moved = {
		...afterMove,
		"IN PROGRESS": ["Migrate the settings API", "Fix flaky sync test"],
	};
	await expect.poll(() => board(page)).toEqual(moved);

	await filterByStatus(page, "TODO");
	await expect(card(page, LICENSES)).toHaveCount(0);
	await filterByStatus(page, "");
	await expect.poll(() => board(page)).toEqual(moved);
});

test("keyboard: Enter on a card's menu button opens the menu instead of starting a drag", async ({
	page,
}) => {
	await card(page, LOGIN).getByRole("button", { name: "More options for task" }).focus();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("button", { name: "Edit" })).toBeVisible();
});

test("sliding off a menu item does not move the card", async ({ page }) => {
	await card(page, CI).getByRole("button", { name: "More options for task" }).click();
	const item = (await page.getByRole("button", { name: "Delete" }).boundingBox())!;
	const y = item.y + item.height / 2;
	await page.mouse.move(item.x + 10, y);
	await page.mouse.down();
	await page.mouse.move(item.x + 300, y, { steps: 10 });
	await page.mouse.up();
	await page.waitForTimeout(300); // the demo API answers after 150 ms
	expect(await board(page)).toEqual(SEED);
});

test("the search box, the filter panel and the filter button show the same filters", async ({
	page,
}) => {
	const search = page.getByLabel("Search tasks");
	const panel = page.getByRole("dialog", { name: "Filter Tasks" });
	const openFilters = page.getByRole("button", { name: /^Open filters/ });
	const flaky = {
		BACKLOG: [],
		TODO: [],
		"IN PROGRESS": ["Fix flaky sync test"],
		DONE: [],
		CANCELLED: [],
	};
	await expect(openFilters).toHaveAccessibleName("Open filters");

	await search.fill("Flaky");
	await expect.poll(() => board(page)).toEqual(flaky);
	await expect(openFilters).toHaveAccessibleName("Open filters, 1 active");
	await openFilters.click();
	await expect(panel.getByLabel("Task Name")).toHaveValue("Flaky");
	await panel.getByRole("button", { name: "Clear All" }).click();
	await page.keyboard.press("Escape");
	await expect(search).toHaveValue("");
	await expect.poll(() => board(page)).toEqual(SEED);

	await openFilters.click();
	await panel.getByLabel("Task Name").fill("flaky");
	await panel.getByRole("button", { name: "Apply Filters" }).click();
	await expect.poll(() => board(page)).toEqual(flaky);
	await expect(search).toHaveValue("flaky");
	await page.getByRole("button", { name: "Clear search" }).click();
	await expect.poll(() => board(page)).toEqual(SEED);

	// A choice that was never applied is gone when the panel opens again.
	await openFilters.click();
	await panel.getByLabel("Status").selectOption("DONE");
	await panel.getByRole("button", { name: "Close filters" }).click();
	await expect(panel).toHaveCount(0);
	await openFilters.click();
	await expect(panel.getByLabel("Status")).toHaveValue("");
});

test("with a filter on, delete and create update the visible list", async ({ page }) => {
	page.on("dialog", (dialog) => void dialog.accept());
	await filterByStatus(page, "TODO");
	await expect(card(page, LOGIN)).toHaveCount(0);

	await card(page, CI).getByRole("button", { name: "More options for task" }).click();
	await page.getByRole("button", { name: "Delete" }).click();
	await expect(page.getByRole("heading", { name: "TODO (01)" })).toBeVisible();
	await expect(card(page, CI)).toHaveCount(0);

	await createTask(page, "Added under a filter");
	await expect(page.getByRole("heading", { name: "TODO (02)" })).toBeVisible();

	await filterByStatus(page, "");
	await expect.poll(() => board(page)).toEqual({ ...SEED, TODO: [DARK, "Added under a filter"] });
});

test("on a phone one whole column fits, the next one shows and the page does not overflow", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const backlog = (await column(page, "BACKLOG").boundingBox())!;
	expect(backlog.x).toBeGreaterThanOrEqual(0);
	expect(backlog.x + backlog.width).toBeLessThan(390);
	const login = (await card(page, LOGIN).boundingBox())!;
	expect(login.x + login.width).toBeLessThanOrEqual(backlog.x + backlog.width);
	expect((await column(page, "TODO").boundingBox())!.x).toBeLessThan(390);
	const menuIcon = card(page, LOGIN).locator(".more-icon-button svg");
	expect((await menuIcon.boundingBox())?.width).toBeGreaterThanOrEqual(20);

	await expect(page.getByRole("button", { name: "DASHBOARD" })).toBeVisible();
	await expect(page.getByRole("button", { name: /CALENDAR/ })).toBeHidden();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	expect(overflow).toBe(0);
});

test.describe("touch", () => {
	test.use({ hasTouch: true });

	test("a card can be dragged to another column by its handle", async ({ page }) => {
		const handle = (await card(page, LOGIN).locator(".drag-handle").boundingBox())!;
		const to = (await card(page, DARK).locator(".drag-handle").boundingBox())!;
		const start = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 };
		const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 - 15 };
		// Real touch input: the browser may take the gesture for scrolling, as on a phone.
		const cdp = await page.context().newCDPSession(page);
		const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number, y?: number) =>
			cdp.send("Input.dispatchTouchEvent", {
				type,
				touchPoints: x === undefined || y === undefined ? [] : [{ x, y }],
			});
		await touch("touchStart", start.x, start.y);
		for (let step = 1; step <= 15; step++) {
			const part = step / 15;
			await touch(
				"touchMove",
				start.x + (end.x - start.x) * part,
				start.y + (end.y - start.y) * part,
			);
		}
		await touch("touchEnd");
		await expect
			.poll(() => board(page))
			.toEqual({ ...SEED, BACKLOG: [LICENSES], TODO: [CI, LOGIN, DARK] });
	});
});
