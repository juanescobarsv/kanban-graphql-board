import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MockedProvider, type MockedResponse } from "@apollo/client/testing";
import { toast } from "react-toastify";
import CardsMore from "./CardsMore";
import { DeleteTaskDocument } from "../../graphql/generated/graphql";
import { task } from "../../test/fixtures";

vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const t = task(1, { name: "Doomed" });

const setup = (mocks: MockedResponse[]) => {
	const onEditClick = vi.fn();
	const onDeleteClick = vi.fn();
	render(
		<MockedProvider mocks={mocks}>
			<CardsMore taskId='t1' taskData={t} onEditClick={onEditClick} onDeleteClick={onDeleteClick}>
				<button>menu</button>
			</CardsMore>
		</MockedProvider>,
	);
	fireEvent.click(screen.getByText("menu"));
	return { onEditClick, onDeleteClick };
};

const deleteMock = (over: Partial<MockedResponse> = {}): MockedResponse => ({
	request: { query: DeleteTaskDocument, variables: { input: { id: "t1" } } },
	result: { data: { deleteTask: t } },
	...over,
});

describe("CardsMore", () => {
	it("edits the task", async () => {
		const { onEditClick } = setup([]);
		fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
		expect(onEditClick).toHaveBeenCalledWith(t);
	});

	it("deletes after confirmation and toasts", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(true);
		const { onDeleteClick } = setup([deleteMock()]);
		fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
		await waitFor(() => expect(onDeleteClick).toHaveBeenCalled());
		expect(toast.success).toHaveBeenCalledWith("Task with Doomed deleted successfully.");
	});

	it("does nothing when the user cancels the confirmation", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(false);
		const { onDeleteClick } = setup([deleteMock()]);
		fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
		expect(window.confirm).toHaveBeenCalled();
		await new Promise((r) => setTimeout(r, 50)); // let a (wrongly) started delete finish
		expect(onDeleteClick).not.toHaveBeenCalled();
		expect(toast.success).not.toHaveBeenCalled();
	});

	it("shows an error toast when the API fails", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(true);
		setup([deleteMock({ result: undefined, error: new Error("nope") })]);
		fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
		await waitFor(() =>
			expect(toast.error).toHaveBeenCalledWith("Error deleting task with ID t1: nope"),
		);
	});
});
