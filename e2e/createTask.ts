import type { Page } from "@playwright/test";

/** Fills in everything the API requires and creates the task. */
export async function createTask(page: Page, name: string) {
	await page.getByRole("button", { name: "Add task" }).click();
	const dialog = page.getByRole("dialog", { name: "Create New Task" });
	await dialog.getByPlaceholder("Task name").fill(name);
	await dialog.getByRole("button", { name: "Estimate" }).click();
	await page.getByRole("button", { name: "2 Points" }).click();
	await dialog.getByRole("button", { name: "Due date" }).click();
	await page.getByText("Today", { exact: true }).click();
	await dialog.getByRole("button", { name: "Create" }).click();
}
