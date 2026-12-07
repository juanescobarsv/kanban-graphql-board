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

	it("filters by name, status, assignee and tag", () => {
		const api = createDemoApi();
		expect(list(api, { name: "FLAKY" }).map((t) => t.name)).toEqual(["Fix flaky sync test"]);
		expect(list(api, { status: "DONE" }).every((t) => t.status === "DONE")).toBe(true);
		expect(list(api, { assigneeId: "u1" }).every((t) => t.assignee?.id === "u1")).toBe(true);
		expect(list(api, { tags: ["IOS"] }).length).toBeGreaterThan(0);
		expect(list(api, { name: "no such task" })).toEqual([]);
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
