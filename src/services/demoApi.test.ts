import { describe, expect, it } from "vitest";
import { createDemoApi } from "./demoApi";

type Row = {
	id: string;
	name: string;
	status: string;
	assignee: { id: string } | null;
	creator: { id: string };
};
const list = (api: ReturnType<typeof createDemoApi>, input: object = {}) =>
	(api.resolve("Tasks", { input }) as { tasks: Row[] }).tasks;

describe("demo API", () => {
	it("returns the profile, the users and tasks in every status", () => {
		const api = createDemoApi();
		expect((api.resolve("Profile", undefined).profile as { id: string }).id).toBe("u1");
		expect((api.resolve("Users", undefined).users as unknown[]).length).toBeGreaterThan(1);
		const statuses = new Set(list(api).map((t) => t.status));
		expect([...statuses].sort()).toEqual(["BACKLOG", "CANCELLED", "DONE", "IN_PROGRESS", "TODO"]);
	});

	const inDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
	it.each<[string, () => object, string[]]>([
		["name", () => ({ name: "FLAKY" }), ["Fix flaky sync test"]],
		["unknown name", () => ({ name: "no such task" }), []],
		["status", () => ({ status: "DONE" }), ["Write the release notes", "Ship the onboarding flow"]],
		[
			"assignee",
			() => ({ assigneeId: "u1" }),
			["Set up the CI pipeline", "Write the release notes"],
		],
		["one tag", () => ({ tags: ["IOS"] }), ["Fix flaky sync test", "Ship the onboarding flow"]],
		[
			"any of two tags",
			() => ({ tags: ["ANDROID", "RAILS"] }),
			[
				"Fix flaky sync test",
				"Migrate the settings API",
				"Write the release notes",
				"Drop support for the old widget",
			],
		],
		[
			"estimate",
			() => ({ pointEstimate: "FOUR" }),
			["Design the login screen", "Add dark mode toggle"],
		],
		["due date", () => ({ dueDate: inDays(5) }), ["Set up the CI pipeline"]],
		["two filters", () => ({ assigneeId: "u1", status: "TODO" }), ["Set up the CI pipeline"]],
	])("filters by %s", (_name, input, names) => {
		expect(list(createDemoApi(), input()).map((t) => t.name)).toEqual(names);
	});

	it("refuses a new task without the fields that the schema requires", () => {
		const api = createDemoApi();
		const input = { name: "Half a task", status: "TODO", tags: [] };
		for (const missing of [
			{ pointEstimate: null, dueDate: "2090-01-01T00:00:00.000Z" },
			{ pointEstimate: "ONE", dueDate: null },
		])
			expect(() => api.resolve("CreateTask", { input: { ...input, ...missing } })).toThrow(
				/required/,
			);
		expect(list(api)).toHaveLength(9);
	});

	it("creates, updates and deletes tasks", () => {
		const api = createDemoApi();
		const created = api.resolve("CreateTask", {
			input: {
				name: "New one",
				status: "TODO",
				pointEstimate: "ONE",
				tags: ["REACT"],
				dueDate: "2090-01-01T00:00:00.000Z",
				assigneeId: "u3",
			},
		}).createTask as Row;
		expect(created.assignee?.id).toBe("u3");
		expect(created.creator.id).toBe("u1");
		expect(list(api).map((t) => t.id)).toContain(created.id);

		const updated = api.resolve("UpdateTask", {
			input: { id: created.id, status: "DONE", assigneeId: null },
		}).updateTask as Row;
		expect(updated.status).toBe("DONE");
		expect(updated.assignee).toBeNull();

		api.resolve("DeleteTask", { input: { id: created.id } });
		expect(list(api).map((t) => t.id)).not.toContain(created.id);
	});

	it("rejects unknown tasks and unknown operations", () => {
		const api = createDemoApi();
		expect(() => api.resolve("DeleteTask", { input: { id: "missing" } })).toThrow(/not found/);
		expect(() => api.resolve("Nope", undefined)).toThrow(/does not implement Nope/);
	});
});
