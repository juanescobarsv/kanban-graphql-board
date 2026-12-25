import * as Popover from "@radix-ui/react-popover";
import React, { useRef, useState } from "react";
import Icons from "../ui-elements/Icon";
import { useMutation } from "@apollo/client";
import { DELETE_TASK_MUTATION } from "../../graphql/mutations";
import type { Task } from "../../graphql/generated/graphql";
import { toast } from "react-toastify";

interface CardsMoreProps {
	children: React.ReactNode;
	onEditClick: (task: Task) => void;
	taskId: string;
	taskData: Task;
}

const CardsMore = ({ children, onEditClick, taskId, taskData }: CardsMoreProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const isDeletedRef = useRef(false);

	const [deleteTask, { loading: deletingTask, error: deleteTaskError }] = useMutation(
		DELETE_TASK_MUTATION,
		{
			refetchQueries: ["Tasks"],
			onCompleted: () => {
				toast.success(`Task with ${taskData.name} deleted successfully.`);
			},
			onError: (error) => {
				toast.error(`Error deleting task with ID ${taskId}: ${error.message}`);
			},
		},
	);

	const handleEdit = () => {
		// The Edit button is about to go away; the edit dialog returns focus to what has it now.
		triggerRef.current?.focus();
		onEditClick(taskData);
		setIsOpen(false);
	};

	const handleDelete = async () => {
		if (deletingTask) return;

		const isConfirmed = window.confirm("Are you sure you want to delete this task?");
		if (!isConfirmed) {
			return;
		}

		try {
			const result = await deleteTask({ variables: { input: { id: taskId } } });
			isDeletedRef.current = Boolean(result.data);
			// After a failure the menu stays open to show the error.
			if (result.data) setIsOpen(false);
		} catch (error: unknown) {
			let errorMessage = "An unexpected error occurred.";
			if (error instanceof Error) {
				// Check if it's an instance of Error
				errorMessage = `An unexpected error occurred before deleting task: ${error.message}`;
			} else if (typeof error === "string") {
				// It could also be a string
				errorMessage = `An unexpected error occurred before deleting task: ${error}`;
			}
			toast.error(errorMessage);
		}
	};

	return (
		<Popover.Root open={isOpen} onOpenChange={setIsOpen}>
			<Popover.Trigger asChild ref={triggerRef}>
				{children}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Content
					aria-label='Task options'
					className='cards-more-popover-content'
					sideOffset={5}
					align='end'
					onCloseAutoFocus={(event) => {
						if (!isDeletedRef.current) return;
						// The card goes away with its menu button, so focus moves to the column heading.
						event.preventDefault();
						triggerRef.current
							?.closest(".cards-column")
							?.querySelector<HTMLElement>(".cards-column__title")
							?.focus();
					}}
				>
					<button className='popover-option' onClick={handleEdit} disabled={deletingTask}>
						<Icons name='pencil' />
						<span>Edit</span>
					</button>

					<button
						className='popover-option popover-option--delete'
						onClick={() => {
							void handleDelete();
						}}
						disabled={deletingTask}
					>
						<Icons name='delete' />
						<span>{deletingTask ? "Deleting..." : "Delete"}</span>
					</button>
					{deleteTaskError && <span className='popover-error-message'>Error deleting!</span>}
					<Popover.Arrow className='popover-arrow' />
				</Popover.Content>
			</Popover.Portal>
		</Popover.Root>
	);
};

export default CardsMore;
