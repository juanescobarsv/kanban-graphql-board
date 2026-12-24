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
 * Where a dropped task ends up. `tasks` must be sorted by position. Only the dropped task changes:
 * its new position lies between its new neighbours. Returns null when the drop changes nothing.
 */
export const placeTask = (
	tasks: Task[],
	activeId: string,
	overId: string,
	status: Status,
	belowOver: boolean,
): Pick<Task, "status" | "position"> | null => {
	const dropped = tasks.find((t) => t.id === activeId);
	if (!dropped) return null;

	const column = tasks.filter((t) => t.status === status);
	const others = column.filter((t) => t.id !== activeId);
	const from = column.indexOf(dropped);
	const over = column.findIndex((t) => t.id === overId);

	let index: number;
	if (overId === status) index = others.length;
	else if (over === -1) return null;
	else if (from === -1) index = belowOver ? over + 1 : over;
	else index = over;
	if (index === from) return null;

	const before = others[index - 1]?.position;
	const after = others[index]?.position;
	let position = dropped.position;
	if (before !== undefined && after !== undefined) position = (before + after) / 2;
	else if (before !== undefined) position = before + 1;
	else if (after !== undefined) position = after - 1;
	return { status, position };
};
