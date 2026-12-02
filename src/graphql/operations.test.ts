import { describe, expect, it } from "vitest";
import { print } from "graphql";
import type { DocumentNode } from "graphql";
import { GET_ALL_USERS, GET_TASKS_LIST, GET_USER_PROFILE } from "./queries";
import { CREATE_TASK_MUTATION, DELETE_TASK_MUTATION, UPDATE_TASK_MUTATION } from "./mutations";
import {
	CreateTaskDocument,
	DeleteTaskDocument,
	ProfileDocument,
	TasksDocument,
	UpdateTaskDocument,
	UsersDocument,
} from "./generated/graphql";

// The hand-written operations feed codegen; the generated documents are what the typed hooks run.
// If someone edits one without regenerating, the types would silently drift from the real query.
describe("hand-written operations match the generated documents", () => {
	const pairs: Array<[string, DocumentNode, DocumentNode]> = [
		["Tasks", GET_TASKS_LIST, TasksDocument],
		["Users", GET_ALL_USERS, UsersDocument],
		["Profile", GET_USER_PROFILE, ProfileDocument],
		["CreateTask", CREATE_TASK_MUTATION, CreateTaskDocument],
		["UpdateTask", UPDATE_TASK_MUTATION, UpdateTaskDocument],
		["DeleteTask", DELETE_TASK_MUTATION, DeleteTaskDocument],
	];
	it.each(pairs)("%s", (_name, handWritten, generated) => {
		expect(print(handWritten)).toBe(print(generated));
	});
});
