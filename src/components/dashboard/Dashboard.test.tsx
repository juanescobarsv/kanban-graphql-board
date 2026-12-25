import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MockedProvider, type MockedResponse } from "@apollo/client/testing";
import Dashboard from "./Dashboard";
import {
	DeleteTaskDocument,
	TasksDocument,
	type FilterTaskInput,
} from "../../graphql/generated/graphql";
import { task } from "../../test/fixtures";

const tasksMock = (
	tasks: Array<ReturnType<typeof task>>,
	input: FilterTaskInput = {},
): MockedResponse => ({
	request: { query: TasksDocument, variables: { input } },
	result: { data: { tasks } },
});

const renderDashboard = (
	mocks: MockedResponse[],
	props: Partial<Parameters<typeof Dashboard>[0]> = {},
) =>
	render(
		<MockedProvider mocks={mocks}>
			<Dashboard onEditTask={vi.fn()} {...props} />
		</MockedProvider>,
	);

describe("Dashboard", () => {
	it("shows a loading state, then tasks grouped into their status columns", async () => {
		renderDashboard([
			tasksMock([
				task(1, { name: "Write docs", status: "TODO" }),
				task(2, { name: "Ship it", status: "DONE" }),
				task(3, { name: "Plan sprint", status: "TODO" }),
			]),
		]);
		expect(screen.getByText(/Loading tasks/)).toBeInTheDocument();

		expect(await screen.findByText("Write docs")).toBeInTheDocument();
		const todo = screen
			.getByRole("heading", { name: "TODO (02)" })
			.closest<HTMLElement>(".cards-column")!;
		expect(within(todo).getByText("Write docs")).toBeInTheDocument();
		expect(within(todo).getByText("Plan sprint")).toBeInTheDocument();
		expect(within(todo).queryByText("Ship it")).not.toBeInTheDocument();
		const done = screen
			.getByRole("heading", { name: "DONE (01)" })
			.closest<HTMLElement>(".cards-column")!;
		expect(within(done).getByText("Ship it")).toBeInTheDocument();
		expect(screen.getByRole("heading", { name: "BACKLOG (0)" })).toBeInTheDocument();
		expect(screen.getAllByText("No tasks in this column yet.")).toHaveLength(3);
	});

	it("renders points, tags and the assignee on a card", async () => {
		renderDashboard([
			tasksMock([task(1, { pointEstimate: "FOUR", tags: ["NODE_JS"], assignee: null })]),
		]);
		expect(await screen.findByText("4 Points")).toBeInTheDocument();
		expect(screen.getByText("NODE JS")).toBeInTheDocument();
		expect(screen.getAllByText("Unassigned").length).toBeGreaterThan(0);
	});

	it("says when a task has no estimate, on the card and in the table", async () => {
		const mocks = [tasksMock([task(1, { name: "Unsized", pointEstimate: null as never })])];
		const { unmount } = renderDashboard(mocks);
		expect(await screen.findByText("No estimate")).toBeInTheDocument();
		expect(screen.queryByText(/null/)).not.toBeInTheDocument();
		unmount();

		renderDashboard(mocks, { view: "table" });
		const row = (await screen.findByRole("button", { name: "Unsized" })).closest("tr")!;
		expect(within(row).getByRole("cell", { name: "None" })).toBeInTheDocument();
	});

	it("tells an empty column from one that a filter emptied", async () => {
		renderDashboard([tasksMock([task(1, { name: "Write docs" })])], {
			filterInput: { name: "docs" },
		});
		expect(await screen.findByText("Write docs")).toBeInTheDocument();
		expect(screen.getAllByText("No matching tasks.")).toHaveLength(4);
		expect(screen.queryByText("No tasks in this column yet.")).not.toBeInTheDocument();
	});

	it("shows the API error message when the query fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		renderDashboard([
			{
				request: { query: TasksDocument, variables: { input: {} } },
				error: new Error("network down"),
			},
		]);
		expect(await screen.findByText(/Error loading tasks: network down/)).toBeInTheDocument();
		expect(screen.getByText(/Check that the GraphQL API/)).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
	});

	it("filters by name on the client and sends the other filters to the API", async () => {
		const filter: FilterTaskInput = { name: "DOCS", status: "TODO" };
		renderDashboard(
			[
				tasksMock([task(1, { name: "Write docs" }), task(2, { name: "Fix bug" })], {
					status: "TODO",
				}),
			],
			{ filterInput: filter },
		);
		expect(await screen.findByText("Write docs")).toBeInTheDocument();
		expect(screen.queryByText("Fix bug")).not.toBeInTheDocument();
	});

	it("ignores spaces around the name search", async () => {
		const mocks = [tasksMock([task(1, { name: "Write docs" }), task(2, { name: "Fix bug" })])];
		const { unmount } = renderDashboard(mocks, { filterInput: { name: "  docs " } });
		expect(await screen.findByText("Write docs")).toBeInTheDocument();
		expect(screen.queryByText("Fix bug")).not.toBeInTheDocument();
		unmount();

		renderDashboard(mocks, { filterInput: { name: "   " } });
		expect(await screen.findByText("Fix bug")).toBeInTheDocument();
		expect(screen.queryByText("No matching tasks.")).not.toBeInTheDocument();
	});

	it("opens the edit callback from a card menu", async () => {
		const onEditTask = vi.fn();
		const t = task(1, { name: "Edit me" });
		renderDashboard([tasksMock([t])], { onEditTask });
		await screen.findByText("Edit me");
		fireEvent.click(screen.getByRole("button", { name: /^More options for task/ }));
		const edit = await screen.findByRole("button", { name: "Edit" });
		fireEvent.click(edit);
		expect(onEditTask).toHaveBeenCalledTimes(1);
		expect(onEditTask.mock.calls[0]?.[0]).toMatchObject({ id: "t1", name: "Edit me" });
	});

	it("removes a deleted card while a filter is active", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(true);
		const doomed = task(1, { name: "Doomed" });
		const kept = task(2, { name: "Kept" });
		renderDashboard(
			[
				tasksMock([doomed, kept], { status: "TODO" }),
				{
					request: { query: DeleteTaskDocument, variables: { input: { id: "t1" } } },
					result: { data: { deleteTask: doomed } },
				},
				tasksMock([kept], { status: "TODO" }),
			],
			{ filterInput: { status: "TODO" } },
		);
		await screen.findByText("Doomed");
		fireEvent.click(screen.getAllByRole("button", { name: /^More options for task/ })[0]);
		fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
		await waitFor(() => expect(screen.queryByText("Doomed")).not.toBeInTheDocument());
		expect(screen.getByText("Kept")).toBeInTheDocument();
	});
});
