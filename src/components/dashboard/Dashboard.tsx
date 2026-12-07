import { useState, useMemo, useCallback, useEffect } from "react";
import CardsColumn from "./CardsColumn";
import TaskTable from "./TaskTable";
import type { CardProps } from "./Cards";
import { useTasksQuery } from "../../graphql/generated/graphql";
import type { Task, TasksQuery, FilterTaskInput, Status } from "../../graphql/generated/graphql";
import {
	convertPointEstimateToNumber,
	getTagColors,
	formatDueDateForCard,
	moveTask,
} from "../../utils/taskHelpers";

import {
	DndContext,
	closestCorners,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
	type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

interface DashboardProps {
	onEditTask: (task: Task) => void;
	filterInput?: FilterTaskInput;
	view?: "board" | "table";
}

const Dashboard = ({ onEditTask, filterInput = {}, view = "board" }: DashboardProps) => {
	const { name: nameFilter, ...apiFilterInput } = filterInput;

	const { loading, error, data, refetch } = useTasksQuery({
		variables: {
			input: apiFilterInput,
		},
	});

	// --- START: React Hook declarations (MUST be at the top level) ---

	// Local state for tasks to handle drag-and-drop updates immediately in the UI
	const [tasks, setTasks] = useState<Task[]>([]);

	// Helper function to transform a Task object into CardProps for the Cards component
	// Using useCallback to memoize this function as it's passed to useMemo for groupedTasks
	const transformTaskToCardProps = useCallback(
		(task: TasksQuery["tasks"][number]): CardProps => {
			const assignedAvatarText = task.assignee?.fullName ?? "Unassigned";

			return {
				id: task.id,
				title: task.name,
				points: `${convertPointEstimateToNumber(task.pointEstimate)} Points`,
				timeTagText: formatDueDateForCard(task.dueDate),
				tags: task.tags.map((tag) => ({
					text: tag.toString().replace("_", " ").toUpperCase(),
					...getTagColors(tag),
				})),
				// IMPORTANT: Using avatarNameForRoboHash to match the Cards.tsx prop
				avatarName: assignedAvatarText, // Use avatarNameForRoboHash
				avatarText: assignedAvatarText,
				taskData: task,
				onEditTask: onEditTask,

				// These counts are not in the current API schema, using placeholders:
				attachmentCount: 0,
				subtaskCount: 5,
				commentCount: 3,
			};
		},
		[onEditTask],
	);

	// Set up Dnd-Kit sensors for pointer and keyboard interactions
	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	// Main drag end handler function
	const handleDragEnd = useCallback(
		(event: DragEndEvent) => {
			const { active, over } = event;

			// If no active or over element, do nothing
			if (!active || !over) return;

			const activeId = String(active.id); // ID of the task being dragged
			const overId = String(over.id); // ID of the element being dragged over

			// Define the expected structure for Dnd-Kit's custom data
			interface DndItemData {
				sortable?: {
					containerId: Status; // The ID of the column (Status enum)
					index: number;
					items: string[];
				};
			}

			// Type assert the active and over data for safer property access
			const activeData = active.data.current as DndItemData | undefined;
			const overData = over.data.current as DndItemData | undefined;

			// Determine the source column ID from the active item's data
			const activeColumnId: Status | undefined = activeData?.sortable?.containerId;
			// Determine the target column ID: it's either the containerId of the over item
			// or the ID of the over element itself (if dropping directly onto a column)
			let targetColumnId: Status | undefined;
			if (overData?.sortable?.containerId) {
				targetColumnId = overData.sortable.containerId;
			} else {
				targetColumnId = typeof over.id === "string" ? (over.id as Status) : undefined;
			}

			// Critical check: ensure both active and target columns are valid
			if (!activeColumnId || !targetColumnId) {
				console.error("Missing column ID for drag operation. Active or Over data incomplete.");
				return;
			}

			// Find the task object that was dragged from the local state
			const draggedTask: Task | undefined = tasks.find((task: Task) => task.id === activeId);

			if (!draggedTask) {
				console.error(`Dragged task with ID ${activeId} not found in state.`);
				return;
			}

			const moved = moveTask(tasks, activeId, overId, activeColumnId, targetColumnId);
			if (moved) {
				setTasks(moved);
				console.warn(`Task ${draggedTask.name} moved to ${targetColumnId}`);
				// TODO: persist status/position changes with the update mutation
			}
		},
		[tasks], // Dependency array for useCallback: tasks state is needed for correct array manipulation
	);

	// Client-side filtering for task name, derived from the local 'tasks' state
	// Use useMemo to re-calculate only when 'tasks' or 'nameFilter' changes
	const filteredTasks: Task[] = useMemo(() => {
		if (nameFilter) {
			return tasks.filter((task: Task) =>
				task.name.toLowerCase().includes(nameFilter.toLowerCase()),
			);
		}
		return tasks;
	}, [tasks, nameFilter]);

	// Group the filtered tasks by their status for rendering into columns
	const groupedTasks: Record<Status, CardProps[]> = useMemo(() => {
		const initialGroups: Record<Status, CardProps[]> = {
			BACKLOG: [],
			TODO: [],
			IN_PROGRESS: [],
			DONE: [],
			CANCELLED: [],
		};

		filteredTasks.forEach((task: Task) => {
			const transformedCard = transformTaskToCardProps(task);
			if (task.status in initialGroups) {
				initialGroups[task.status].push(transformedCard);
			} else {
				console.warn(`Task with unknown status "${task.status}" encountered.`);
			}
		});
		return initialGroups;
	}, [filteredTasks, transformTaskToCardProps]); // Re-memoize if filteredTasks or transform logic changes

	// --- END: React Hook declarations ---

	// Update local tasks state when the Apollo query data changes
	useEffect(() => {
		if (data?.tasks) {
			setTasks(data.tasks);
		}
	}, [data?.tasks]);

	// Handle loading and error states for the main query
	if (loading) {
		return (
			<div className='dashboard loading-message' role='status'>
				Loading tasks from API...
			</div>
		);
	}

	if (error) {
		// Explicitly cast error to Error to ensure 'message' property exists for TypeScript
		return (
			<div className='dashboard error-message' role='alert'>
				<p>Error loading tasks: {(error as Error).message}</p>
				<p>
					This board was built against a training API that is no longer online, so a live deployment
					cannot load tasks. The tests and the demo capture in the README show the board working
					against a mocked API.
				</p>
				<button type='button' onClick={() => void refetch()}>
					Try again
				</button>
			</div>
		);
	}

	if (view === "table") {
		return <TaskTable tasks={filteredTasks} onEditTask={onEditTask} />;
	}

	// Define the desired order of columns to render
	const columnOrder: Status[] = ["BACKLOG", "TODO", "IN_PROGRESS", "DONE", "CANCELLED"];

	return (
		// The DndContext wraps the entire draggable/droppable area
		<DndContext
			sensors={sensors}
			collisionDetection={closestCorners}
			onDragEnd={(event) => {
				void handleDragEnd(event);
			}}
		>
			<div className='dashboard'>
				{columnOrder.map((status) => (
					<CardsColumn
						key={status}
						columnId={status}
						title={status.replace("_", " ")}
						cards={groupedTasks[status]}
						onEditTask={onEditTask}
					/>
				))}
			</div>
		</DndContext>
	);
};

export default Dashboard;
