import type { Page, Route } from "@playwright/test";

const stamp = "2025-01-01T00:00:00.000Z";
const users = [1, 2].map((n) => ({
	__typename: "User",
	id: `u${n}`,
	fullName: `User ${n}`,
	email: `user${n}@example.test`,
	avatar: null,
	type: "CANDIDATE",
	createdAt: stamp,
	updatedAt: stamp,
}));

const baseTask = (
	n: number,
	name: string,
	status: string,
	tags: string[],
	pointEstimate = "TWO",
): Record<string, unknown> & { id: string; name: string } => ({
	__typename: "Task",
	id: `t${n}`,
	name,
	status,
	pointEstimate,
	dueDate: "2090-06-15T00:00:00.000Z",
	tags,
	position: n,
	assignee: users[0],
	creator: users[1],
	createdAt: stamp,
});

export const seedTasks = () => [
	baseTask(1, "Design the login screen", "BACKLOG", ["REACT"], "FOUR"),
	baseTask(2, "Set up CI pipeline", "TODO", ["NODE_JS"]),
	baseTask(3, "Fix flaky sync test", "IN_PROGRESS", ["ANDROID", "IOS"], "ONE"),
	baseTask(4, "Release notes", "DONE", ["RAILS"], "ZERO"),
];

/**
 * Replaces the GraphQL API with an in-memory fake and blocks every other external request,
 * so tests are deterministic and never reach the network. Returns the list of blocked URLs.
 */
export async function mockApi(page: Page) {
	const tasks = seedTasks();
	const blocked: string[] = [];
	let nextId = 100;

	await page.route("**/graphql", async (route: Route) => {
		const body = route.request().postDataJSON() as {
			operationName: string;
			variables: { input?: Record<string, unknown> };
		};
		const input = body.variables.input ?? {};
		let data: unknown;
		switch (body.operationName) {
			case "Tasks": {
				const status = input.status as string | undefined;
				data = { tasks: tasks.filter((t) => !status || t.status === status) };
				break;
			}
			case "Users":
				data = { users };
				break;
			case "CreateTask": {
				const created = {
					...baseTask(
						nextId++,
						String(input.name),
						String(input.status),
						(input.tags as string[]) ?? [],
						"ZERO",
					),
					assignee: null,
				};
				tasks.push(created);
				data = { createTask: created };
				break;
			}
			case "DeleteTask": {
				const i = tasks.findIndex((t) => t.id === input.id);
				data = { deleteTask: tasks.splice(i, 1)[0] };
				break;
			}
			default:
				return route.fulfill({
					status: 400,
					json: { errors: [{ message: `unmocked ${body.operationName}` }] },
				});
		}
		return route.fulfill({ json: { data } });
	});

	// Avatar images come from third-party hosts: answer with a tiny local PNG.
	const png = Buffer.from(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
		"base64",
	);
	await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, (route) => {
		const url = route.request().url();
		if (url.endsWith("/graphql")) return route.fallback();
		if (/robohash|placehold/.test(url))
			return route.fulfill({ contentType: "image/png", body: png });
		blocked.push(url);
		return route.abort();
	});
	return { tasks, blocked };
}
