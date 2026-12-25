import type {
	CreateTaskInput,
	FilterTaskInput,
	PointEstimate,
	Status,
	Task,
	TaskTag,
	UpdateTaskInput,
	User,
} from "../graphql/generated/graphql";

/**
 * In-browser stand-in for the challenge's GraphQL API, which no longer exists. It answers the six
 * operations the board uses from sample data held in memory, so a deployment works without a server.
 * Changes last until the page reloads.
 */

type StoredTask = Omit<Task, "assignee" | "creator"> & {
	assigneeId: string | null;
	creatorId: string;
};
type Variables = Record<string, unknown> | undefined;

const STAMP = "2026-01-01T00:00:00.000Z";
const DAY = 24 * 60 * 60 * 1000;

const person = (n: number, fullName: string, type: User["type"]): User => ({
	__typename: "User",
	id: `u${n}`,
	fullName,
	email: `${fullName.toLowerCase().replace(/[^a-z]+/g, ".")}@example.test`,
	avatar: null,
	type,
	createdAt: STAMP as unknown as Date,
	updatedAt: STAMP as unknown as Date,
});

export const DEMO_USERS: User[] = [
	person(1, "Ada Torres", "ADMIN"),
	person(2, "Ben Okafor", "CANDIDATE"),
	person(3, "Chloe Martin", "CANDIDATE"),
	person(4, "Dev Patel", "CANDIDATE"),
];

const inDays = (days: number): string => new Date(Date.now() + days * DAY).toISOString();

const SEED: Array<[string, Status, PointEstimate, TaskTag[], number, string | null]> = [
	["Design the login screen", "BACKLOG", "FOUR", ["REACT"], 14, "u2"],
	["Audit third-party licenses", "BACKLOG", "ONE", ["NODE_JS"], 30, null],
	["Set up the CI pipeline", "TODO", "TWO", ["NODE_JS"], 5, "u1"],
	["Add dark mode toggle", "TODO", "FOUR", ["REACT"], 9, "u3"],
	["Fix flaky sync test", "IN_PROGRESS", "ONE", ["ANDROID", "IOS"], 2, "u4"],
	["Migrate the settings API", "IN_PROGRESS", "EIGHT", ["RAILS", "NODE_JS"], 12, "u2"],
	["Write the release notes", "DONE", "ZERO", ["RAILS"], -3, "u1"],
	["Ship the onboarding flow", "DONE", "TWO", ["REACT", "IOS"], -7, "u3"],
	["Drop support for the old widget", "CANCELLED", "ONE", ["ANDROID"], -1, null],
];

export function createDemoApi() {
	const users = DEMO_USERS;
	const me = users[0];
	let nextId = 100;
	const tasks: StoredTask[] = SEED.map(
		([name, status, pointEstimate, tags, due, assigneeId], i) => ({
			__typename: "Task",
			id: `t${i + 1}`,
			name,
			status,
			pointEstimate,
			dueDate: inDays(due) as unknown as Date,
			tags,
			position: i + 1,
			createdAt: STAMP as unknown as Date,
			assigneeId,
			creatorId: i % 2 === 0 ? "u1" : "u2",
		}),
	);

	const user = (id: string | null): User | null => users.find((u) => u.id === id) ?? null;
	const expand = (t: StoredTask): Task => {
		const { assigneeId, creatorId, ...rest } = t;
		return { ...rest, assignee: user(assigneeId), creator: user(creatorId) ?? me };
	};
	const sameDay = (a: unknown, b: unknown) =>
		new Date(String(a)).toDateString() === new Date(String(b)).toDateString();

	function matches(task: StoredTask, f: FilterTaskInput): boolean {
		if (f.name && !task.name.toLowerCase().includes(f.name.toLowerCase())) return false;
		if (f.status && task.status !== f.status) return false;
		if (f.assigneeId && task.assigneeId !== f.assigneeId) return false;
		if (f.ownerId && task.creatorId !== f.ownerId) return false;
		if (f.pointEstimate && task.pointEstimate !== f.pointEstimate) return false;
		if (f.tags?.length && !f.tags.some((tag) => task.tags.includes(tag))) return false;
		if (f.dueDate && !sameDay(task.dueDate, f.dueDate)) return false;
		return true;
	}

	const find = (id: string): StoredTask => {
		const found = tasks.find((t) => t.id === id);
		if (!found) throw new Error(`Task ${id} not found`);
		return found;
	};

	return {
		resolve(operationName: string | undefined, variables: Variables): Record<string, unknown> {
			const input = (variables?.input ?? {}) as Record<string, unknown>;
			switch (operationName) {
				case "Profile":
					return { profile: me };
				case "Users":
					return { users };
				case "Tasks":
					return {
						tasks: tasks
							.filter((t) => matches(t, input))
							.sort((a, b) => a.position - b.position)
							.map(expand),
					};
				case "CreateTask": {
					for (const field of ["name", "status", "pointEstimate", "dueDate", "tags"])
						if (input[field] == null) throw new Error(`CreateTaskInput.${field} is required`);
					const data = input as unknown as CreateTaskInput;
					const created: StoredTask = {
						__typename: "Task",
						id: `t${nextId++}`,
						name: data.name,
						status: data.status,
						pointEstimate: data.pointEstimate,
						dueDate: data.dueDate,
						tags: data.tags,
						position: Math.max(0, ...tasks.map((t) => t.position)) + 1,
						createdAt: new Date().toISOString() as unknown as Date,
						assigneeId: data.assigneeId ?? null,
						creatorId: me.id,
					};
					tasks.push(created);
					return { createTask: expand(created) };
				}
				case "UpdateTask": {
					const data = input as unknown as UpdateTaskInput;
					const task = find(data.id);
					if (data.name != null) task.name = data.name;
					if (data.status != null) task.status = data.status;
					if (data.pointEstimate != null) task.pointEstimate = data.pointEstimate;
					if (data.dueDate != null) task.dueDate = data.dueDate;
					if (data.tags != null) task.tags = data.tags;
					if (data.position != null) task.position = data.position;
					if (data.assigneeId !== undefined) task.assigneeId = data.assigneeId;
					return { updateTask: expand(task) };
				}
				case "DeleteTask": {
					const task = find(String(input.id));
					tasks.splice(tasks.indexOf(task), 1);
					return { deleteTask: expand(task) };
				}
				default:
					throw new Error(`The demo API does not implement ${operationName ?? "this operation"}`);
			}
		},
	};
}
