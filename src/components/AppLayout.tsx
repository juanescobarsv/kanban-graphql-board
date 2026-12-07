import React, { useState, Suspense } from "react";
import Sidebar from "./sidebar-topbar/Sidebar";
import TopBar from "./sidebar-topbar/TopBar";
import Icons from "./ui-elements/Icon";
import { SwitchButton, AddButton } from "./ui-elements/Button";
import type { Task, FilterTaskInput } from "../graphql/generated/graphql";
import { isDemoApi } from "../services/apolloClient";
const LazyDashboard = React.lazy(() => import("./dashboard/Dashboard"));
const LazyTaskFormModal = React.lazy(() => import("./modals-popovers/NewTask"));
const LazyFilterPanel = React.lazy(() => import("./modals-popovers/FilterPanel"));

const AppLayout = () => {
	const [isTaskFormModalOpen, setIsTaskFormModalOpen] = useState(false);
	const [taskBeingEdited, setTaskBeingEdited] = useState<Task | null>(null);

	const [currentFilters, setCurrentFilters] = useState<FilterTaskInput>({});
	const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

	const [view, setView] = useState<"board" | "table">("board");

	const handleSwitchSelect = (selected: "menu" | "function") => {
		setView(selected === "menu" ? "table" : "board");
	};

	const handleAddButtonClick = () => {
		setTaskBeingEdited(null);
		setIsTaskFormModalOpen(true);
	};

	const handleSearchChange = (term: string) => {
		setCurrentFilters((prevFilters) => ({
			...prevFilters,
			name: term ? term.toLowerCase() : undefined,
		}));
	};

	const handleApplyFilters = (filters: FilterTaskInput) => {
		setCurrentFilters(filters);
		console.warn("Applied Filters:", filters);
	};

	const handleEditTask = (task: Task) => {
		setTaskBeingEdited(task);
		setIsTaskFormModalOpen(true);
	};

	const handleTaskFormModalClose = () => {
		setIsTaskFormModalOpen(false);
		setTaskBeingEdited(null);
	};

	const handleOpenFilterModal = () => {
		setIsFilterModalOpen(true);
	};

	const handleCloseFilterModal = () => {
		setIsFilterModalOpen(false);
	};

	// Mount each heavy dialog (and download its chunk) on first open, then keep it mounted.
	const [hasOpenedTaskForm, setHasOpenedTaskForm] = useState(false);
	const [hasOpenedFilters, setHasOpenedFilters] = useState(false);
	if (isTaskFormModalOpen && !hasOpenedTaskForm) setHasOpenedTaskForm(true);
	if (isFilterModalOpen && !hasOpenedFilters) setHasOpenedFilters(true);

	return (
		<div className='app-layout'>
			<div className='sidebar-container'>
				<Sidebar />
			</div>

			<div className='main-content'>
				{isDemoApi && (
					<p className='demo-note' role='note'>
						Demo data: the original Ravn GraphQL API is gone, so this board runs on built-in sample
						data in your browser. Your changes last until you reload.
					</p>
				)}
				<div className='main-content__header'>
					<TopBar onSearchChange={handleSearchChange} />
				</div>
				<div className='main-content__controls'>
					<SwitchButton onSelect={handleSwitchSelect} />
					<div className='switch-button-group'>
						<button
							className='filter-button'
							onClick={handleOpenFilterModal}
							aria-label='Open filters'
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
			</div>

			<Suspense fallback={null}>
				{hasOpenedTaskForm && (
					<LazyTaskFormModal
						isOpen={isTaskFormModalOpen}
						onClose={handleTaskFormModalClose}
						taskToEdit={taskBeingEdited}
					/>
				)}
				{hasOpenedFilters && (
					<LazyFilterPanel
						isOpen={isFilterModalOpen}
						onClose={handleCloseFilterModal}
						onApplyFilters={handleApplyFilters}
						currentFilters={currentFilters}
					/>
				)}
			</Suspense>
		</div>
	);
};

export default AppLayout;
