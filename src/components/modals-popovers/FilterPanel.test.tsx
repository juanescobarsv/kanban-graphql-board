import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing";
import FilterPanel from "./FilterPanel";
import { UsersDocument } from "../../graphql/generated/graphql";
import { user } from "../../test/fixtures";

const setup = (currentFilters = {}) => {
	const onApplyFilters = vi.fn();
	const onClose = vi.fn();
	render(
		<MockedProvider
			mocks={[
				{ request: { query: UsersDocument }, result: { data: { users: [user(1), user(2)] } } },
			]}
		>
			<FilterPanel
				isOpen
				onClose={onClose}
				onApplyFilters={onApplyFilters}
				currentFilters={currentFilters}
			/>
		</MockedProvider>,
	);
	return { onApplyFilters, onClose };
};

describe("FilterPanel", () => {
	it("applies the chosen filters (name lower-cased) and closes", async () => {
		const { onApplyFilters, onClose } = setup();
		await userEvent.type(screen.getByLabelText("Task Name:"), "Docs");
		await userEvent.selectOptions(screen.getByLabelText("Status:"), "IN_PROGRESS");
		await userEvent.selectOptions(screen.getByLabelText("Estimated Points:"), "FOUR");
		await userEvent.click(screen.getByLabelText("NODE JS"));
		await userEvent.click(screen.getByLabelText("REACT"));
		await userEvent.click(screen.getByLabelText("REACT")); // untick again
		expect(await screen.findByRole("option", { name: "User 2" })).toBeInTheDocument();
		await userEvent.selectOptions(screen.getByLabelText("Owner:"), "u2");
		await userEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
		expect(onApplyFilters).toHaveBeenCalledWith({
			name: "docs",
			status: "IN_PROGRESS",
			pointEstimate: "FOUR",
			tags: ["NODE_JS"],
			assigneeId: "u2",
		});
		expect(onClose).toHaveBeenCalled();
	});

	it("starts from the current filters and Clear All resets them", async () => {
		const { onApplyFilters } = setup({ name: "abc", status: "DONE" });
		expect(screen.getByLabelText("Task Name:")).toHaveValue("abc");
		expect(screen.getByLabelText("Status:")).toHaveValue("DONE");
		await userEvent.click(screen.getByRole("button", { name: "Clear All" }));
		expect(onApplyFilters).toHaveBeenCalledWith({});
		expect(screen.getByLabelText("Task Name:")).toHaveValue("");
	});

	it("closes from the close button", async () => {
		const { onClose } = setup();
		await userEvent.click(screen.getByRole("button", { name: "Close filters" }));
		expect(onClose).toHaveBeenCalled();
	});
});
