import { expect, test } from "@playwright/test";

test("the deployed build shows a working board on built-in sample data", async ({ page }) => {
	const failed: string[] = [];
	page.on("requestfailed", (request) => failed.push(request.url()));

	await page.goto("/");
	await expect(page.getByRole("note")).toContainText("the original GraphQL API is gone");
	await expect(page.getByText(/Error loading tasks/)).toHaveCount(0);

	const todo = page.locator(".cards-column", { has: page.getByRole("heading", { name: /^TODO/ }) });
	await expect(todo.getByText("Set up the CI pipeline")).toBeVisible();
	await expect(page.getByRole("heading", { name: "DONE (02)" })).toBeVisible();

	await page.getByPlaceholder("Search").fill("flaky");
	await expect(page.getByText("Fix flaky sync test")).toBeVisible();
	await expect(page.getByText("Set up the CI pipeline")).toHaveCount(0);
	await page.getByPlaceholder("Search").fill("");

	await page.getByRole("button", { name: "Add task" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByPlaceholder("Task name").fill("Try the demo board");
	await dialog.getByRole("button", { name: "Create" }).click();
	await expect(todo.getByText("Try the demo board")).toBeVisible();

	expect(failed, "the demo build must not depend on any network request").toEqual(
		failed.filter((url) => !/robohash|placehold/.test(url)),
	);
});
