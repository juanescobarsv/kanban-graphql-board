import { useMemo, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import CardsColumn from "./CardsColumn";
import TaskTable from "./TaskTable";
import { CardContent, type CardProps } from "./Cards";
import { useTasksQuery, useUpdateTaskMutation } from "../../graphql/generated/graphql";
import type { Task, TasksQuery, FilterTaskInput, Status } from "../../graphql/generated/graphql";
import {
	convertPointEstimateToNumber,
	getTagColors,
	formatDueDateForCard,
	placeTask,
} from "../../utils/taskHelpers";

import {
	DndContext,
	DragOverlay,
	closestCorners,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
	type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

// The columns in the order they are shown.
const COLUMN_ORDER: Status[] = ["BACKLOG", "TODO", "IN_PROGRESS", "DONE", "CANCELLED"];

interface DashboardProps {
	onEditTask: (task: Task) => void;
	filterInput?: FilterTaskInput;
	view?: "board" | "table";
}

const Dashboard = ({ onEditTask, filterInput = {}, view = "board" }: DashboardProps) => {
	const { name, ...apiFilterInput } = filterInput;
	const nameFilter = name?.trim();

	const { loading, error, data, refetch } = useTasksQuery({
		variables: {
			input: apiFilterInput,
		},
		// Lists cached for other filters go stale after every create, edit, move or delete.
		// The first read and every filter change go to the API; after that the cache drives the board.
		fetchPolicy: "network-only",
		nextFetchPolicy: "cache-first",
	});

	const [updateTask] = useUpdateTaskMutation({
		refetchQueries: ["Tasks"],
		onError: (error) => {
			toast.error(`Failed to move task: ${error.message}`);
		},
	});

	const tasks: Task[] = useMemo(
		() => [...(data?.tasks ?? [])].sort((a, b) => a.position - b.position),
		[data?.tasks],
	);

	// Helper function to transform a Task object into CardProps for the Cards component
	// Using useCallback to memoize this function as it's passed to useMemo for groupedTasks
	const transformTaskToCardProps = useCallback(
		(task: TasksQuery["tasks"][number]): CardProps => {
			const assignedAvatarText = task.assignee?.fullName ?? "Unassigned";
			const points = convertPointEstimateToNumber(task.pointEstimate);

			return {
				id: task.id,
				title: task.name,
				points: points === null ? "No estimate" : `${points} Points`,
				timeTagText: formatDueDateForCard(task.dueDate),
				tags: task.tags.map((tag) => ({
					text: tag.toString().replace("_", " ").toUpperCase(),
					...getTagColors(tag),
				})),
				avatarName: assignedAvatarText,
				avatarText: assignedAvatarText,
				taskData: task,
				onEditTask: onEditTask,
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

	const [draggedId, setDraggedId] = useState<string | null>(null);

	const handleDragEnd = useCallback(
		({ active, over }: DragEndEvent) => {
			setDraggedId(null);
			if (!over) return;

			// A card reports its column as the sortable container; a column is its own drop target.
			const overData = over.data.current as { sortable?: { containerId: Status } } | undefined;
			const status = overData?.sortable?.containerId ?? (over.id as Status);

			const dropped = active.rect.current.translated;
			const belowOver =
				!!dropped && dropped.top + dropped.height / 2 > over.rect.top + over.rect.height / 2;

			const task = tasks.find((t) => t.id === active.id);
			const place = placeTask(tasks, String(active.id), String(over.id), status, belowOver);
			if (!task || !place) return;

			// The optimistic response moves the card at once; Apollo rolls it back if the API fails.
			void updateTask({
				variables: { input: { id: task.id, ...place } },
				optimisticResponse: { updateTask: { ...task, ...place } },
			});
		},
		[tasks, updateTask],
	);

	// Client-side filtering for task name, over the loaded tasks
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

	const isFiltering = Boolean(nameFilter) || Object.values(apiFilterInput).some(Boolean);
	const firstMatch = isFiltering
		? COLUMN_ORDER.findIndex((status) => groupedTasks[status].length > 0)
		: -1;

	// The board is wider than most screens, so a match in a later column would look like no match.
	const boardRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const board = boardRef.current;
		const column = board?.children[firstMatch];
		if (!board || !column) return;
		const boardBox = board.getBoundingClientRect();
		const columnBox = column.getBoundingClientRect();
		if (columnBox.left < boardBox.left || columnBox.right > boardBox.right) {
			board.scrollLeft += columnBox.left - boardBox.left;
		}
	}, [firstMatch, nameFilter, loading, view]);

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
					Check that the GraphQL API at <code>VITE_GRAPHQL_API_URI</code> is running. Without{" "}
					<code>VITE_LIVE_API=true</code> the board uses built-in sample data and needs no API.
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

	const draggedTask = tasks.find((task) => task.id === draggedId);

	return (
		// The DndContext wraps the entire draggable/droppable area
		<DndContext
			sensors={sensors}
			collisionDetection={closestCorners}
			onDragStart={({ active }) => setDraggedId(String(active.id))}
			onDragCancel={() => setDraggedId(null)}
			onDragEnd={handleDragEnd}
		>
			<div className='dashboard' ref={boardRef}>
				{COLUMN_ORDER.map((status) => (
					<CardsColumn
						key={status}
						columnId={status}
						title={status.replace("_", " ")}
						cards={groupedTasks[status]}
						isFiltering={isFiltering}
						onEditTask={onEditTask}
					/>
				))}
			</div>
			{/* Without an overlay a card snaps back while it is over another column. */}
			<DragOverlay dropAnimation={null}>
				{draggedTask && (
					<div className='card' inert>
						<CardContent {...transformTaskToCardProps(draggedTask)} />
					</div>
				)}
			</DragOverlay>
		</DndContext>
	);
};

export default Dashboard;
