import { useRef, useState, Suspense } from "react";
import Sidebar from "./sidebar-topbar/Sidebar";
import TopBar from "./sidebar-topbar/TopBar";
import Icons from "./ui-elements/Icon";
import { SwitchButton, AddButton } from "./ui-elements/Button";
import type { Task, FilterTaskInput } from "../graphql/generated/graphql";
import { isDemoApi } from "../services/apolloClient";
import { lazyChunk } from "../utils/lazyChunk";

const LazyDashboard = lazyChunk(() => import("./dashboard/Dashboard"));
const LazyTaskFormModal = lazyChunk(() => import("./modals-popovers/NewTask"));
const LazyFilterPanel = lazyChunk(() => import("./modals-popovers/FilterPanel"));

const AppLayout = () => {
	const [isTaskFormModalOpen, setIsTaskFormModalOpen] = useState(false);
	const [taskBeingEdited, setTaskBeingEdited] = useState<Task | null>(null);

	const [currentFilters, setCurrentFilters] = useState<FilterTaskInput>({});
	const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

	const [view, setView] = useState<"board" | "table">("board");

	const handleSwitchSelect = (selected: "menu" | "function") => {
		setView(selected === "menu" ? "table" : "board");
	};

	// Both dialogs open from state, not from a Radix trigger, so Radix cannot know where to return focus.
	const openerRef = useRef<HTMLElement | null>(null);
	const rememberOpener = () => {
		openerRef.current = document.activeElement as HTMLElement | null;
	};
	const returnFocus = (event: Event) => {
		event.preventDefault();
		openerRef.current?.focus();
	};

	const handleAddButtonClick = () => {
		rememberOpener();
		setTaskBeingEdited(null);
		setIsTaskFormModalOpen(true);
	};

	const handleSearchChange = (term: string) => {
		setCurrentFilters((prevFilters) => ({
			...prevFilters,
			name: term || undefined,
		}));
	};

	const handleApplyFilters = (filters: FilterTaskInput) => {
		setCurrentFilters(filters);
	};

	const handleEditTask = (task: Task) => {
		rememberOpener();
		setTaskBeingEdited(task);
		setIsTaskFormModalOpen(true);
	};

	const handleTaskFormModalClose = () => {
		setIsTaskFormModalOpen(false);
		setTaskBeingEdited(null);
	};

	const handleOpenFilterModal = () => {
		rememberOpener();
		setFilterOpenings((count) => count + 1);
		setIsFilterModalOpen(true);
	};

	const handleCloseFilterModal = () => {
		setIsFilterModalOpen(false);
	};

	// Mount each heavy dialog (and download its chunk) on first open, then keep it mounted.
	const [hasOpenedTaskForm, setHasOpenedTaskForm] = useState(false);
	// Each opening mounts a new filter panel, so choices that were never applied do not come back.
	const [filterOpenings, setFilterOpenings] = useState(0);
	if (isTaskFormModalOpen && !hasOpenedTaskForm) setHasOpenedTaskForm(true);

	const activeFilters = Object.values(currentFilters).filter(Boolean).length;

	return (
		<div className='app-layout'>
			<div className='sidebar-container'>
				<Sidebar />
			</div>

			<main className='main-content'>
				<h1 className='visually-hidden'>Task board</h1>
				{isDemoApi && (
					<p className='demo-note' role='note'>
						Demo data: the original Ravn GraphQL API is gone, so this board runs on built-in sample
						data in your browser. Your changes last until you reload.
					</p>
				)}
				<div className='main-content__header'>
					<TopBar searchTerm={currentFilters.name ?? ""} onSearchChange={handleSearchChange} />
				</div>
				<div className='main-content__controls'>
					<SwitchButton onSelect={handleSwitchSelect} />
					<div className='switch-button-group'>
						<button
							className={`filter-button ${activeFilters ? "filter-button--active" : ""}`}
							onClick={handleOpenFilterModal}
							aria-label={activeFilters ? `Open filters, ${activeFilters} active` : "Open filters"}
						>
							<Icons name='filter' />
						</button>
						<AddButton onClick={handleAddButtonClick} />
					</div>
				</div>

				<div className='main-content__task-board-wrapper'>
					<Suspense
						fallback={
							<div className='dashboard loading-message' role='status' aria-live='polite'>
								Loading tasks...
							</div>
						}
					>
						<LazyDashboard onEditTask={handleEditTask} filterInput={currentFilters} view={view} />
					</Suspense>
				</div>
			</main>

			<Suspense fallback={null}>
				{hasOpenedTaskForm && (
					<LazyTaskFormModal
						isOpen={isTaskFormModalOpen}
						onClose={handleTaskFormModalClose}
						onCloseAutoFocus={returnFocus}
						taskToEdit={taskBeingEdited}
					/>
				)}
				{filterOpenings > 0 && (
					<LazyFilterPanel
						key={filterOpenings}
						isOpen={isFilterModalOpen}
						onClose={handleCloseFilterModal}
						onCloseAutoFocus={returnFocus}
						onApplyFilters={handleApplyFilters}
						currentFilters={currentFilters}
					/>
				)}
			</Suspense>
		</div>
	);
};

export default AppLayout;
