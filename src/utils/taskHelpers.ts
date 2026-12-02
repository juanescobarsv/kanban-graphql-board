import { arrayMove } from "@dnd-kit/sortable";
import type { PointEstimate, Status, Task, TaskTag } from "../graphql/generated/graphql";

// Helper functions for PointsEstimate
export const getPointEstimateEnum = (estimate: number | null): PointEstimate | null => {
	switch (estimate) {
		case 0:
			return "ZERO";
		case 1:
			return "ONE";
		case 2:
			return "TWO";
		case 4:
			return "FOUR";
		case 8:
			return "EIGHT";
		default:
			console.warn(
				`Attempted to convert unknown estimate number: ${estimate}. Defaulting to ZERO.`,
			);
			return "ZERO";
	}
};

export const convertPointEstimateToNumber = (
	pointEstimate: PointEstimate | null | undefined,
): number | null => {
	switch (pointEstimate) {
		case "ZERO":
			return 0;
		case "ONE":
			return 1;
		case "TWO":
			return 2;
		case "FOUR":
			return 4;
		case "EIGHT":
			return 8;
		default:
			return null;
	}
};

// Helper functions for Tags
export const getTagColors = (tag: TaskTag): { backgroundColor: string; textColor: string } => {
	switch (tag) {
		case "IOS":
			return {
				backgroundColor: "var(--color-neutral-4-1)",
				textColor: "var(--color-neutral-1)",
			};
		case "ANDROID":
			return {
				backgroundColor: "var(--color-secondary-4-1)",
				textColor: "var(--color-secondary-4)",
			};
		case "REACT":
			return {
				backgroundColor: "var(--color-blue-light)",
				textColor: "var(--color-blue-bright)",
			};
		case "NODE_JS":
			return {
				backgroundColor: "var(--color-tertiary-4-1)",
				textColor: "var(--color-tertiary-4)",
			};
		case "RAILS":
			return {
				backgroundColor: "var(--color-primary-4-1)",
				textColor: "var(--color-primary-4)",
			};
		default:
			return {
				backgroundColor: "var(--color-neutral-4)",
				textColor: "var(--color-neutral-1)",
			};
	}
};

// Helper function to format dueDate for the card's timeTagText
export const formatDueDateForCard = (dueDate: Date | null | undefined): string => {
	if (!dueDate) return "N/A";

	const today = new Date();
	today.setHours(0, 0, 0, 0); // Normalize to start of day
	const yesterday = new Date(today);
	yesterday.setDate(today.getDate() - 1);

	const taskDate = new Date(dueDate);
	taskDate.setHours(0, 0, 0, 0); // Normalize to start of day

	if (taskDate.getTime() === today.getTime()) {
		return "TODAY";
	} else if (taskDate.getTime() === yesterday.getTime()) {
		return "YESTERDAY";
	} else {
		// Format as "DD MONTH,YYYY" format
		const day = taskDate.getDate();
		const month = taskDate.toLocaleString("en-US", { month: "long" }).toUpperCase();
		const year = taskDate.getFullYear();
		return `${day} ${month}, ${year}`;
	}
};

/**
 * Pure result of dropping a task: a new column changes its status, the same column reorders it.
 * Returns null when nothing changes.
 */
export const moveTask = (
	tasks: Task[],
	activeId: string,
	overId: string,
	activeColumnId: Status,
	targetColumnId: Status,
): Task[] | null => {
	if (activeColumnId !== targetColumnId) {
		return tasks.map((t) => (t.id === activeId ? { ...t, status: targetColumnId } : t));
	}
	const column = tasks.filter((t) => t.status === activeColumnId);
	const oldIndex = column.findIndex((t) => t.id === activeId);
	const newIndex = column.findIndex((t) => t.id === overId);
	if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return null;
	const outside = tasks.filter((t) => t.status !== activeColumnId);
	return [...outside, ...arrayMove(column, oldIndex, newIndex)];
};
