import type { Task, User } from "../graphql/generated/graphql";

export const user = (n: number): User => ({
	__typename: "User",
	id: `u${n}`,
	fullName: `User ${n}`,
	email: `user${n}@example.test`,
	avatar: null,
	type: "CANDIDATE",
	createdAt: "2025-01-01T00:00:00.000Z" as unknown as Date,
	updatedAt: "2025-01-01T00:00:00.000Z" as unknown as Date,
});

export const task = (n: number, over: Partial<Task> = {}): Task => ({
	__typename: "Task",
	id: `t${n}`,
	name: `Task ${n}`,
	status: "TODO",
	pointEstimate: "TWO",
	dueDate: "2030-01-15T00:00:00.000Z" as unknown as Date,
	tags: ["REACT"],
	position: n,
	assignee: user(1),
	creator: user(2),
	createdAt: "2025-01-01T00:00:00.000Z" as unknown as Date,
	...over,
});
