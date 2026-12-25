import { expect, test, type Page } from "@playwright/test";

const PHONE = { width: 390, height: 844 };
const column = (page: Page, name: string) =>
	page.locator(".cards-column", {
		has: page.getByRole("heading", { level: 2, name: new RegExp(`^${name} \\(`) }),
	});

test("the 404 page is styled and its heading is readable in both themes", async ({ page }) => {
	await page.setViewportSize(PHONE);
	await page.goto("/nope/xyz");
	const heading = page.getByRole("heading", { name: "404" });
	/** WCAG contrast of the heading against the page. */
	const contrast = () =>
		heading.evaluate((el) => {
			const luminance = (color: string) => {
				const [r, g, b] = color
					.match(/\d+/g)!
					.slice(0, 3)
					.map((v) => Number(v) / 255)
					.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};
			const [a, b] = [
				getComputedStyle(el).color,
				getComputedStyle(document.body).backgroundColor,
			].map(luminance);
			return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
		});
	expect(await contrast()).toBeGreaterThan(4.5);
	await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
	expect(await contrast()).toBeGreaterThan(4.5);

	const text = (await page.getByText("Page Not Found").boundingBox())!;
	const link = (await page.getByRole("link", { name: "Go to Home" }).boundingBox())!;
	expect(link.y - (text.y + text.height)).toBeGreaterThanOrEqual(16);
	expect(Math.abs(link.x + link.width / 2 - PHONE.width / 2)).toBeLessThan(2);
});

for (const viewport of [PHONE, { width: 1440, height: 900 }]) {
	test(`a search scrolls the board to its first match at ${viewport.width}px`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await page.goto("/");
		await expect(page.getByText("Ship the onboarding flow")).toBeAttached();
		await expect(column(page, "DONE")).not.toBeInViewport({ ratio: 0.9 });

		await page.getByPlaceholder("Search").fill("onboarding");
		await expect(page.getByText("Ship the onboarding flow")).toBeInViewport({ ratio: 1 });
		await expect(column(page, "TODO")).toContainText("No matching tasks.");
		await expect(page.getByText("No tasks in this column yet.")).toHaveCount(0);
	});
}

test("a filter that reloads the list also scrolls to its first match on a phone", async ({
	page,
}) => {
	await page.setViewportSize(PHONE);
	await page.goto("/");
	await page.getByRole("button", { name: "Open filters" }).click();
	const panel = page.getByRole("dialog", { name: "Filter Tasks" });
	await panel.getByLabel("Status").selectOption("DONE");
	await panel.getByRole("button", { name: "Apply Filters" }).click();
	await expect(page.getByText("Ship the onboarding flow")).toBeInViewport({ ratio: 1 });
});

test("the page does not slide sideways on a phone", async ({ page }) => {
	await page.setViewportSize(PHONE);
	await page.goto("/");
	await expect(page.getByText("Design the login screen")).toBeVisible();
	const sizes = await page
		.locator(".app-layout")
		.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
	expect(sizes.scroll).toBe(sizes.client);
	const logo = (await page.locator(".sidebar__logo img").boundingBox())!;
	expect(logo.x).toBeGreaterThanOrEqual(0);
	expect(logo.x + logo.width).toBeLessThanOrEqual(PHONE.width);
});

test("the task form asks for what the API requires, and Create looks disabled until it has a name", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Add task" }).click();
	const dialog = page.getByRole("dialog", { name: "Create New Task" });
	const create = dialog.getByRole("button", { name: "Create" });
	const opacity = () => create.evaluate((el) => Number(getComputedStyle(el).opacity));
	expect(await opacity()).toBeLessThan(0.7);
	await dialog.getByPlaceholder("Task name").fill("Needs more");
	expect(await opacity()).toBe(1);
	await create.click();
	await expect(dialog.getByRole("alert")).toHaveText("Choose an estimate and a due date.");
	await dialog.getByRole("button", { name: "Estimate" }).click();
	await page.getByRole("button", { name: "2 Points" }).click();
	await expect(dialog.getByRole("alert")).toHaveText("Choose a due date.");
	await dialog.getByRole("button", { name: "Due date" }).click();
	await page.getByText("Today", { exact: true }).click();
	await expect(dialog.getByRole("alert")).toHaveCount(0);
	await create.click();
	const card = page.locator(".card", { hasText: "Needs more" });
	await expect(card.locator(".card__points")).toHaveText("2 Points");
	await expect(card).toContainText("TODAY");
});

test("an assignee can be removed again", async ({ page }) => {
	await page.goto("/");
	const card = page.locator(".card", { hasText: "Fix flaky sync test" });
	await expect(card).toContainText("Dev Patel");
	await card.getByRole("button", { name: "More options for task" }).click();
	await page.getByRole("button", { name: "Edit" }).click();
	const dialog = page.getByRole("dialog", { name: "Edit Task" });
	await dialog.getByRole("button", { name: "Dev Patel" }).click();
	await page.getByRole("button", { name: "Unassigned" }).click();
	await dialog.getByRole("button", { name: "Update" }).click();
	await expect(dialog).toHaveCount(0);
	await expect(card).toContainText("Unassigned");
});

test("deleting a task under a filter and clearing the filter logs nothing", async ({ page }) => {
	const logged: string[] = [];
	page.on("console", (message) => {
		// Avatars come from a third party and may fail to load.
		if (["warning", "error"].includes(message.type()) && !message.text().includes("Failed to load"))
			logged.push(message.text());
	});
	page.on("dialog", (dialog) => void dialog.accept());
	await page.goto("/");
	await expect(page.getByRole("heading", { name: "BACKLOG (02)" })).toBeVisible();
	const filterByStatus = async (status: string) => {
		await page.getByRole("button", { name: "Open filters" }).click();
		const panel = page.getByRole("dialog", { name: "Filter Tasks" });
		await panel.getByLabel("Status").selectOption(status);
		await panel.getByRole("button", { name: "Apply Filters" }).click();
	};
	await filterByStatus("BACKLOG");
	await expect(page.getByRole("heading", { name: "TODO (0)" })).toBeVisible();
	const card = page.locator(".cards-column .card", { hasText: "Design the login screen" });
	await card.getByRole("button", { name: "More options for task" }).click();
	await page.getByRole("button", { name: "Delete" }).click();
	await expect(card).toHaveCount(0);
	// The full list is read again, one task shorter than the cached one.
	await filterByStatus("");
	await expect(page.getByRole("heading", { name: "TODO (02)" })).toBeVisible();
	await expect(page.getByRole("heading", { name: "BACKLOG (01)" })).toBeVisible();
	expect(logged).toEqual([]);
});

test("Try again recovers after a part of the app fails to download", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByText("Ship the onboarding flow")).toBeAttached();

	const chunk = /\/assets\/NewTask-.*\.js/;
	await page.route(chunk, (route) => route.abort());
	await page.getByRole("button", { name: "Add task" }).click();
	await expect(page.getByText("Something went wrong.")).toBeVisible();

	await page.unroute(chunk);
	await page.getByRole("button", { name: "Try again" }).click();
	await page.getByRole("button", { name: "Add task" }).click();
	await expect(page.getByRole("dialog", { name: "Create New Task" })).toBeVisible();
});
