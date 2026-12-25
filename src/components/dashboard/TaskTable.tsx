import type { Status, Task } from "../../graphql/generated/graphql";
import { convertPointEstimateToNumber, formatDueDateForCard } from "../../utils/taskHelpers";

const STATUS_ORDER: Status[] = ["BACKLOG", "TODO", "IN_PROGRESS", "DONE", "CANCELLED"];

interface TaskTableProps {
	tasks: Task[];
	onEditTask: (task: Task) => void;
}

const TaskTable = ({ tasks, onEditTask }: TaskTableProps) => {
	const rows = [...tasks].sort(
		(a, b) =>
			STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.position - b.position,
	);

	return (
		<div className='task-table-wrapper' role='region' aria-label='Tasks table' tabIndex={0}>
			<table className='task-table'>
				<caption className='visually-hidden'>All tasks, grouped by status</caption>
				<thead>
					<tr>
						<th scope='col'>Task</th>
						<th scope='col'>Status</th>
						<th scope='col'>Points</th>
						<th scope='col'>Due</th>
						<th scope='col'>Labels</th>
						<th scope='col'>Assignee</th>
					</tr>
				</thead>
				<tbody>
					{rows.length === 0 ? (
						<tr>
							<td colSpan={6}>No tasks match the current filters.</td>
						</tr>
					) : (
						rows.map((task) => (
							<tr key={task.id}>
								<th scope='row'>
									<button
										type='button'
										className='task-table__name'
										onClick={() => onEditTask(task)}
									>
										{task.name}
									</button>
								</th>
								<td>{task.status.replace("_", " ")}</td>
								<td>{convertPointEstimateToNumber(task.pointEstimate) ?? "None"}</td>
								<td>{formatDueDateForCard(task.dueDate)}</td>
								<td>{task.tags.map((tag) => tag.replace("_", " ")).join(", ") || "None"}</td>
								<td>{task.assignee?.fullName ?? "Unassigned"}</td>
							</tr>
						))
					)}
				</tbody>
			</table>
		</div>
	);
};

export default TaskTable;
