import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { MockedProvider, type MockedResponse } from "@apollo/client/testing";
import { toast } from "react-toastify";
import type { ReactNode } from "react";
import type { DragEndEvent } from "@dnd-kit/core";
import Dashboard from "./Dashboard";
import {
	TasksDocument,
	UpdateTaskDocument,
	type Status,
	type Task,
} from "../../graphql/generated/graphql";
import { task } from "../../test/fixtures";

vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// jsdom has no layout, so these tests call the drop handler with hand-built events and check what
// is sent to the API. That dnd-kit really produces such events is checked by the browser drags in
// e2e/demo-changes.spec.ts.
const captured: { onDragEnd?: (e: DragEndEvent) => void } = {};
vi.mock("@dnd-kit/core", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@dnd-kit/core")>();
	return {
		...actual,
		DndContext: (props: { onDragEnd: (e: DragEndEvent) => void; children: ReactNode }) => {
			captured.onDragEnd = props.onDragEnd;
			return <>{props.children}</>;
		},
	};
});

const rect = (top: number) => ({ top, height: 100, left: 0, width: 100, right: 100, bottom: 0 });
const drop = (activeId: string, overId: string, overColumn?: Status, activeTop = 0) =>
	act(() =>
		captured.onDragEnd?.({
			active: { id: activeId, rect: { current: { initial: null, translated: rect(activeTop) } } },
			over: {
				id: overId,
				rect: rect(0),
				data: { current: overColumn && { sortable: { containerId: overColumn } } },
			},
		} as unknown as DragEndEvent),
	);

const titles = (column: string) =>
	within(
		screen
			.getByRole("heading", { name: new RegExp(`^${column} `) })
			.closest<HTMLElement>(".cards-column")!,
	)
		.getAllByRole("heading", { level: 3 })
		.map((h) => h.textContent);

const one = task(1, { name: "One" });
const two = task(2, { name: "Two" });
const three = task(3, { name: "Three", status: "DONE" });

const tasksMock = (tasks: Task[]): MockedResponse => ({
	request: { query: TasksDocument, variables: { input: {} } },
	result: { data: { tasks } },
});

/** Renders the board; the API accepts only this change and then returns the changed list. */
const renderBoard = async (change?: Pick<Task, "id" | "status" | "position">, fails = false) => {
	const tasks = [one, two, three];
	const saved = tasks.map((t) => (t.id === change?.id ? { ...t, ...change } : t));
	const save = vi.fn(() => ({ data: { updateTask: saved.find((t) => t.id === change?.id) } }));
	const update: MockedResponse = {
		request: { query: UpdateTaskDocument, variables: { input: change } },
		...(fails ? { error: new Error("nope"), delay: 50 } : { result: save }),
	};
	render(
		<MockedProvider mocks={[tasksMock(tasks), update, tasksMock(fails ? tasks : saved)]}>
			<Dashboard onEditTask={vi.fn()} />
		</MockedProvider>,
	);
	await screen.findByText("One");
	return save;
};

describe("Dashboard drag and drop", () => {
	beforeEach(() => vi.mocked(toast.error).mockClear());

	it("saves the new column when a card is dropped on an empty column", async () => {
		const save = await renderBoard({ id: "t1", status: "BACKLOG", position: 1 });
		drop("t1", "BACKLOG");
		await waitFor(() => expect(titles("BACKLOG")).toEqual(["One"]));
		expect(titles("TODO")).toEqual(["Two"]);
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
		expect(toast.error).not.toHaveBeenCalled();
	});

	it("saves the place above or below the card it is dropped on", async () => {
		const save = await renderBoard({ id: "t1", status: "DONE", position: 4 });
		drop("t1", "t3", "DONE", 30);
		await waitFor(() => expect(titles("DONE")).toEqual(["Three", "One"]));
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
	});

	it("saves a reorder within a column", async () => {
		const save = await renderBoard({ id: "t1", status: "TODO", position: 3 });
		drop("t1", "t2", "TODO");
		await waitFor(() => expect(titles("TODO")).toEqual(["Two", "One"]));
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
	});

	it("puts the card back and says so when the API rejects the move", async () => {
		await renderBoard({ id: "t1", status: "BACKLOG", position: 1 }, true);
		drop("t1", "BACKLOG");
		await waitFor(() => expect(titles("BACKLOG")).toEqual(["One"]));
		await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to move task: nope"));
		expect(titles("TODO")).toEqual(["One", "Two"]);
	});

	it("sends nothing for a drop outside the board, on itself or of an unknown card", async () => {
		await renderBoard();
		act(() => captured.onDragEnd?.({ active: { id: "t1" }, over: null } as never));
		drop("t1", "t1", "TODO");
		drop("nope", "DONE");
		// Any request would hit the unmatched mock and raise the error toast.
		await new Promise((r) => setTimeout(r, 50));
		expect(toast.error).not.toHaveBeenCalled();
		expect(titles("TODO")).toEqual(["One", "Two"]);
	});
});
