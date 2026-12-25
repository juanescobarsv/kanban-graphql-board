import type { KeyboardEventHandler, PointerEvent, PointerEventHandler, ReactNode } from "react";
import MenuIcon from "../sidebar-topbar/SidebarMenuIcon";
import Tags from "../ui-elements/Tag";
import Avatar from "../ui-elements/Avatar";
import CardsMore from "./CardsMore";
import type { Status, Task } from "../../graphql/generated/graphql";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export interface CardProps {
	id: string;
	title: string;
	points: string;
	timeTagText: string;
	tags: Array<{ text: string; backgroundColor: string; textColor: string }>;
	avatarName: string;
	avatarText: string;
	className?: string;
	taskData: Task;
	onEditTask: (task: Task) => void;
}

const DragHandleIcon = () => (
	<span className='drag-handle'>
		<MenuIcon iconName='drag' />
	</span>
);

/** What a card shows, shared by the sortable card and the copy that follows the pointer in a drag. */
export const CardContent = ({
	id,
	title,
	points,
	timeTagText,
	tags,
	avatarName,
	avatarText,
	taskData,
	onEditTask,
	dragHandle,
}: CardProps & { dragHandle?: ReactNode }) => {
	const getDateTagColors = (
		dueDate: Date | null | undefined,
		status: Status,
	): { backgroundColor: string; textColor?: string } => {
		if (!dueDate || status === "DONE" || status === "CANCELLED") {
			// No date, or nothing left to be late for
			return {
				backgroundColor: "var(--color-neutral-3)",
			};
		}

		const today = new Date();
		today.setHours(0, 0, 0, 0);

		const due = new Date(dueDate);
		due.setHours(0, 0, 0, 0);

		const diffTime = due.getTime() - today.getTime();
		// Rounded, because a day is 23 or 25 hours long when the clocks change.
		const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

		if (diffDays < 0) {
			// Final colors NOT the same as suggested by Figma, but it looks better,
			// leaving them commented in case of wanting 1:1 coloring.

			// Past due = red
			return {
				backgroundColor: "var(--color-primary-3)",
				textColor: "var(--color-on-tag)",
				// backgroundColor: "var(--color-primary-4-1)",
				// textColor: "var(--color-primary-4)",
			};
		} else if (diffDays <= 1) {
			// Due today or tomorrow = yellow
			return {
				backgroundColor: "var(--color-tertiary-3)",
				textColor: "var(--color-on-tag)",
				// backgroundColor: "var(--color-tertiary-4-1)",
				// textColor: "var(--color-tertiary-4)",
			};
		} else {
			return {
				// +2 days left = green
				backgroundColor: "var(--color-secondary-3)",
				textColor: "var(--color-on-tag)",
				// backgroundColor: "var(--color-secondary-4-1)",
				// textColor: "var(--color-secondary-4)",
			};
		}
	};

	const dateTagColors = getDateTagColors(taskData.dueDate, taskData.status);

	return (
		<>
			{/* Section 1: Title */}
			<div className='card__section-1'>
				{dragHandle ?? <DragHandleIcon />}
				<h3 className='card__title'>{title}</h3>
				<CardsMore taskId={id} taskData={taskData} onEditClick={onEditTask}>
					<button className='more-icon-button' aria-label={`More options for task ${title}`}>
						<MenuIcon iconName='more_X' />
					</button>
				</CardsMore>
			</div>

			{/* Section 2: Points and Date Tag */}
			<div className='card__section-2'>
				<span className='card__points'>{points}</span>
				<Tags
					text={timeTagText}
					iconName='alarm'
					backgroundColor={dateTagColors.backgroundColor}
					textColor={dateTagColors.textColor}
				/>
			</div>

			{/* Section 3: Tags */}
			<div className='card__section-3'>
				{tags.map((tag, index) => (
					<Tags
						key={index}
						text={tag.text}
						backgroundColor={tag.backgroundColor}
						textColor={tag.textColor}
					/>
				))}
			</div>

			{/* Section 4: Assignee */}
			<div className='card__section-4'>
				<Avatar avatarName={avatarName} size='s' text={avatarText} />
			</div>
		</>
	);
};

const Cards = (props: CardProps) => {
	const {
		attributes,
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: props.id });

	// The pointer can drag the whole card. The keyboard uses the handle, a button of its own, because
	// a card that is itself a button must not contain the menu button.
	const { onKeyDown, onPointerDown } = listeners ?? {};
	// React also sends events from the open menu here, although the menu is not inside the card.
	const startDrag = (event: PointerEvent<HTMLLIElement>) => {
		if (event.currentTarget.contains(event.target as Node))
			(onPointerDown as PointerEventHandler | undefined)?.(event);
	};

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1, // Make card semi-transparent when dragging
	};

	const cardClasses = ["card"];
	if (props.className) {
		cardClasses.push(props.className);
	}

	return (
		<li ref={setNodeRef} style={style} onPointerDown={startDrag} className={cardClasses.join(" ")}>
			<CardContent
				{...props}
				dragHandle={
					<button
						type='button'
						ref={setActivatorNodeRef}
						{...attributes}
						onKeyDown={onKeyDown as KeyboardEventHandler}
						className='drag-handle'
						aria-label={`Move ${props.title}`}
					>
						<MenuIcon iconName='drag' />
					</button>
				}
			/>
		</li>
	);
};

export default Cards;

export const EmptyCard = ({ isFiltering }: { isFiltering: boolean }) => {
	return (
		<div className='card empty'>
			{/* Section 1: Title */}
			<div className='card__section-1'>
				<h3 className='card__title'>
					{isFiltering ? "No matching tasks." : "No tasks in this column yet."}
				</h3>
			</div>
		</div>
	);
};
