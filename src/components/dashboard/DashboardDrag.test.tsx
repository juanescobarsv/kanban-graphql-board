import { describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import type { ReactNode } from "react";
import type { DragEndEvent } from "@dnd-kit/core";
import Dashboard from "./Dashboard";
import { TasksDocument } from "../../graphql/generated/graphql";
import { task } from "../../test/fixtures";

// jsdom has no layout, so real pointer drags cannot be simulated. Capture the DndContext
// handler and call it with the same event shape dnd-kit produces.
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

const event = (activeId: string, activeCol: string | undefined, overId: string, overCol?: string) =>
	({
		active: {
			id: activeId,
			data: { current: activeCol ? { sortable: { containerId: activeCol } } : undefined },
		},
		over: {
			id: overId,
			data: { current: overCol ? { sortable: { containerId: overCol } } : undefined },
		},
	}) as unknown as DragEndEvent;

const column = (name: string) =>
	screen
		.getByRole("heading", { name: new RegExp(`^${name} `) })
		.closest<HTMLElement>(".cards-column")!;

const renderBoard = async () => {
	vi.spyOn(console, "warn").mockImplementation(() => {});
	vi.spyOn(console, "error").mockImplementation(() => {});
	render(
		<MockedProvider
			mocks={[
				{
					request: { query: TasksDocument, variables: { input: {} } },
					result: { data: { tasks: [task(1, { name: "One" }), task(2, { name: "Two" })] } },
				},
			]}
		>
			<Dashboard onEditTask={vi.fn()} />
		</MockedProvider>,
	);
	await screen.findByText("One");
};

describe("Dashboard drag and drop", () => {
	it("moves a card to another column when dropped on its droppable area", async () => {
		await renderBoard();
		act(() => captured.onDragEnd?.(event("t1", "TODO", "DONE")));
		expect(within(column("DONE")).getByText("One")).toBeInTheDocument();
		expect(within(column("TODO")).queryByText("One")).not.toBeInTheDocument();
	});

	it("moves a card to the column of the card it is dropped on", async () => {
		await renderBoard();
		act(() => captured.onDragEnd?.(event("t1", "TODO", "t2", "IN_PROGRESS")));
		expect(within(column("IN PROGRESS")).getByText("One")).toBeInTheDocument();
	});

	it("reorders within a column", async () => {
		await renderBoard();
		act(() => captured.onDragEnd?.(event("t1", "TODO", "t2", "TODO")));
		const titles = within(column("TODO"))
			.getAllByRole("heading", { level: 3 })
			.map((h) => h.textContent);
		expect(titles).toEqual(["Two", "One"]);
	});

	it("ignores incomplete or unknown drops", async () => {
		await renderBoard();
		act(() =>
			captured.onDragEnd?.({ active: { id: "t1" }, over: null } as unknown as DragEndEvent),
		);
		act(() => captured.onDragEnd?.(event("t1", undefined, "DONE")));
		act(() => captured.onDragEnd?.(event("nope", "TODO", "DONE")));
		expect(within(column("TODO")).getByText("One")).toBeInTheDocument();
		expect(console.error).toHaveBeenCalledTimes(2);
	});
});
