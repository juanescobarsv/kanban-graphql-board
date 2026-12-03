import { expect, test } from "@playwright/test";
import { mockApi } from "./mockApi";

test("browse, search, create and delete a task without touching the network", async ({ page }) => {
	const api = await mockApi(page);
	page.on("dialog", (d) => void d.accept());

	await page.goto("/");

	// Browse: tasks are grouped into status columns
	const todo = page.locator(".cards-column", { has: page.getByRole("heading", { name: /^TODO/ }) });
	await expect(page.getByRole("heading", { name: "BACKLOG (01)" })).toBeVisible();
	await expect(todo.getByText("Set up CI pipeline")).toBeVisible();
	await expect(page.getByRole("heading", { name: "IN PROGRESS (01)" })).toBeVisible();
	await expect(page.getByText("NODE JS")).toBeVisible();

	// Search narrows the board by name
	await page.getByPlaceholder("Search").fill("flaky");
	await expect(page.getByText("Fix flaky sync test")).toBeVisible();
	await expect(page.getByText("Set up CI pipeline")).toHaveCount(0);
	await page.getByPlaceholder("Search").fill("");
	await expect(page.getByText("Set up CI pipeline")).toBeVisible();

	// Create a task through the modal
	await page.getByRole("button", { name: "Add task" }).click();
	const dialog = page.getByRole("dialog");
	await expect(dialog.getByRole("button", { name: "Create" })).toBeDisabled();
	await dialog.getByPlaceholder("Task name").fill("Write the e2e test");
	await dialog.getByRole("button", { name: "Create" }).click();
	await expect(page.getByText("Task Write the e2e test created successfully!")).toBeVisible();
	await expect(todo.getByText("Write the e2e test")).toBeVisible();
	await expect(page.getByRole("heading", { name: "TODO (02)" })).toBeVisible();

	// Delete it again from the card menu
	await todo
		.locator(".card", { hasText: "Write the e2e test" })
		.getByRole("button", { name: "More options for task" })
		.click();
	await page.getByRole("button", { name: "Delete" }).click();
	await expect(todo.getByText("Write the e2e test")).toHaveCount(0);

	expect(api.tasks.map((t) => t.name)).not.toContain("Write the e2e test");
	expect(api.blocked, "no request may leave the machine").toEqual([]);
});

test("shows the API error instead of an empty board", async ({ page }) => {
	await page.route("**/graphql", (route) =>
		route.fulfill({ status: 500, json: { errors: [{ message: "boom" }] } }),
	);
	await page.goto("/");
	await expect(page.getByText(/Error loading tasks/)).toBeVisible();
});

test("unknown routes show the 404 page", async ({ page }) => {
	await mockApi(page);
	await page.goto("/nope");
	await expect(page.getByText("Page Not Found")).toBeVisible();
	await page.getByRole("link", { name: "Go to Home" }).click();
	await expect(page.locator(".app-layout")).toBeVisible();
});

test("the lazy-loaded filter panel opens, filters the board and closes", async ({ page }) => {
	await mockApi(page);
	await page.goto("/");
	await expect(page.getByText("Set up CI pipeline")).toBeVisible();

	await page.getByRole("button", { name: "Open filters" }).click();
	const panel = page.getByRole("dialog", { name: "Filter Tasks" });
	await expect(panel).toBeVisible();

	await panel.getByPlaceholder("Filter by name").fill("flaky");
	await panel.getByRole("button", { name: "Apply Filters" }).click();
	await expect(panel).toHaveCount(0);
	await expect(page.getByText("Fix flaky sync test")).toBeVisible();
	await expect(page.getByText("Set up CI pipeline")).toHaveCount(0);
});
