import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TaskTable from "./TaskTable";
import { task } from "../../test/fixtures";

describe("TaskTable", () => {
	it("lists tasks grouped by status and opens one for editing", async () => {
		const onEditTask = vi.fn();
		const done = task(1, { name: "Done task", status: "DONE", position: 1 });
		const backlog = task(2, { name: "Backlog task", status: "BACKLOG", position: 2 });
		render(<TaskTable tasks={[done, backlog]} onEditTask={onEditTask} />);

		const rows = screen.getAllByRole("row").slice(1);
		expect(within(rows[0]).getByText("Backlog task")).toBeInTheDocument();
		expect(within(rows[1]).getByText("Done task")).toBeInTheDocument();
		expect(within(rows[1]).getByText("User 1")).toBeInTheDocument();

		await userEvent.click(screen.getByRole("button", { name: "Done task" }));
		expect(onEditTask).toHaveBeenCalledWith(done);
	});

	it("shows an empty message", () => {
		render(<TaskTable tasks={[]} onEditTask={() => {}} />);
		expect(screen.getByText("No tasks match the current filters.")).toBeInTheDocument();
	});
});
