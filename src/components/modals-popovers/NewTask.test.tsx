import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider, type MockedResponse } from "@apollo/client/testing";
import { toast } from "react-toastify";
import TaskFormModal from "./NewTask";
import { CreateTaskDocument, UpdateTaskDocument } from "../../graphql/generated/graphql";
import { task } from "../../test/fixtures";

vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const renderModal = (
	mocks: MockedResponse[],
	props: Partial<Parameters<typeof TaskFormModal>[0]> = {},
) => {
	const onClose = vi.fn();
	const modal = (over: typeof props = {}) => (
		<MockedProvider mocks={mocks}>
			<TaskFormModal isOpen onClose={onClose} taskToEdit={null} {...props} {...over} />
		</MockedProvider>
	);
	const { rerender } = render(modal());
	return { onClose, update: (over: typeof props) => rerender(modal(over)) };
};

const today = () => new Date(new Date().setHours(0, 0, 0, 0));
const pickEstimateAndDate = async () => {
	await userEvent.click(screen.getByRole("button", { name: "Estimate" }));
	await userEvent.click(await screen.findByText("4 Points"));
	await userEvent.click(screen.getByRole("button", { name: "Due date" }));
	await userEvent.click(await screen.findByText("Today"));
};

describe("TaskFormModal", () => {
	it("disables Create until a name is typed", async () => {
		renderModal([]);
		const create = screen.getByRole("button", { name: "Create" });
		expect(create).toBeDisabled();
		await userEvent.type(screen.getByPlaceholderText("Task name"), "  ");
		expect(create).toBeDisabled();
		await userEvent.type(screen.getByPlaceholderText("Task name"), "Hello");
		expect(create).toBeEnabled();
	});

	it("creates a task with TODO status, closes and shows a toast", async () => {
		const created = task(9, {
			name: "Brand new",
			pointEstimate: "FOUR",
			tags: [],
			assignee: null,
		});
		let called = false;
		const { onClose } = renderModal([
			{
				request: {
					query: CreateTaskDocument,
					variables: {
						input: {
							name: "Brand new",
							pointEstimate: "FOUR",
							assigneeId: null,
							tags: [],
							dueDate: today(),
							status: "TODO",
						},
					},
				},
				result: () => {
					called = true;
					return { data: { createTask: created } };
				},
			},
		]);
		await userEvent.type(screen.getByPlaceholderText("Task name"), "  Brand new ");
		await pickEstimateAndDate();
		await userEvent.click(screen.getByRole("button", { name: "Create" }));
		await waitFor(() => expect(onClose).toHaveBeenCalled());
		expect(called).toBe(true);
		expect(toast.success).toHaveBeenCalledWith("Task Brand new created successfully!");
	});

	it("submits with Enter and reports API errors without closing", async () => {
		const { onClose, update } = renderModal([
			{
				request: {
					query: CreateTaskDocument,
					variables: {
						input: {
							name: "Oops",
							pointEstimate: "FOUR",
							assigneeId: null,
							tags: [],
							dueDate: today(),
							status: "TODO",
						},
					},
				},
				error: new Error("server said no"),
			},
		]);
		await pickEstimateAndDate();
		await userEvent.type(screen.getByPlaceholderText("Task name"), "Oops{Enter}");
		await waitFor(() =>
			expect(toast.error).toHaveBeenCalledWith("Failed to create task: server said no"),
		);
		expect(onClose).not.toHaveBeenCalled();
		expect(await screen.findByRole("alert")).toHaveTextContent("Error: server said no");

		// The error belongs to that attempt, not to the next task that is opened.
		update({ isOpen: false });
		update({ taskToEdit: task(3) });
		expect(screen.getByRole("button", { name: "Update" })).toBeInTheDocument();
		await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
	});

	it("closes with Escape when nothing is being saved", async () => {
		const { onClose } = renderModal([]);
		await userEvent.keyboard("{Escape}");
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("sends nothing and says what is missing without an estimate or a due date", async () => {
		renderModal([]);
		await userEvent.type(screen.getByPlaceholderText("Task name"), "Too little{Enter}");
		expect(screen.getByRole("alert")).toHaveTextContent("Choose an estimate and a due date.");
		await pickEstimateAndDate();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("prefills an existing task and sends an update keeping status and position", async () => {
		const existing = task(3, {
			name: "Old name",
			status: "DONE",
			position: 7,
			pointEstimate: "FOUR",
			tags: ["IOS"],
		});
		const { onClose } = renderModal(
			[
				{
					request: {
						query: UpdateTaskDocument,
						variables: {
							input: {
								id: "t3",
								name: "Old name!",
								pointEstimate: "FOUR",
								assigneeId: "u1",
								tags: ["IOS"],
								dueDate: new Date(existing.dueDate),
								status: "DONE",
								position: 7,
							},
						},
					},
					delay: 50,
					result: { data: { updateTask: { ...existing, name: "Old name!" } } },
				},
			],
			{ taskToEdit: existing },
		);
		const input = screen.getByPlaceholderText("Task name");
		expect(input).toHaveValue("Old name");
		expect(screen.getByText("4 Points")).toBeInTheDocument();
		expect(screen.getByText("User 1")).toBeInTheDocument();
		await userEvent.type(input, "!");
		await userEvent.click(screen.getByRole("button", { name: "Update" }));
		expect(await screen.findByRole("status")).toHaveTextContent("Update task...");
		expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
		// Closing now would let this save close whichever task is opened next.
		await userEvent.keyboard("{Escape}");
		expect(onClose).not.toHaveBeenCalled();
		await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
		expect(toast.success).toHaveBeenCalledWith("Task Old name! updated successfully!");
	});

	it("removes a selected tag and Cancel closes the modal", async () => {
		const { onClose } = renderModal([], { taskToEdit: task(1, { tags: ["IOS", "REACT"] }) });
		await userEvent.click(screen.getByRole("button", { name: "Remove IOS tag" }));
		expect(screen.queryByRole("button", { name: "Remove IOS tag" })).not.toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Remove REACT tag" })).toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
		expect(onClose).toHaveBeenCalled();
	});
});

describe("TaskFormModal option popovers", () => {
	it("lets the user pick an estimate", async () => {
		renderModal([]);
		await userEvent.click(screen.getByRole("button", { name: "Estimate" }));
		await userEvent.click(await screen.findByText("4 Points"));
		expect(screen.getByRole("button", { name: "4 Points" })).toBeInTheDocument();
	});

	it("lets the user pick tags", async () => {
		renderModal([]);
		await userEvent.click(screen.getByRole("button", { name: "Label" }));
		await userEvent.click(await screen.findByText("REACT"));
		expect(await screen.findByRole("button", { name: "Remove REACT tag" })).toBeInTheDocument();
	});
});
