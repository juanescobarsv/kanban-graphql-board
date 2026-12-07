import SidebarItem from "./SidebarItem";

// Define a type for your navigation items
interface NavItem {
	id: string;
	label: string;
	iconName: string; // Corresponds to the name in Icons.tsx
	placeholder?: boolean;
}

const navItems: NavItem[] = [
	{ id: "dashboard", label: "DASHBOARD", iconName: "function" },
	{ id: "my-task", label: "MY TASK", iconName: "menu", placeholder: true },
	{ id: "projects", label: "PROJECTS", iconName: "suitcase", placeholder: true },
	{ id: "calendar", label: "CALENDAR", iconName: "calendar", placeholder: true },
	{ id: "time-manage", label: "TIME MANAGE", iconName: "time", placeholder: true },
	{ id: "reports", label: "REPORTS", iconName: "pie", placeholder: true },
	{ id: "settings", label: "SETTINGS", iconName: "setting", placeholder: true },
];

// Sidebar component
const Sidebar = () => {
	return (
		<aside className='sidebar'>
			<div className='sidebar__logo'>
				<img src='/logo.svg' alt='Raven Logo' />
			</div>
			<nav className='sidebar__nav'>
				{navItems.map((item) => (
					<SidebarItem
						key={item.id}
						label={item.label}
						iconName={item.iconName}
						isSelected={item.id === "dashboard"}
						placeholder={item.placeholder}
					/>
				))}
			</nav>
		</aside>
	);
};

export default Sidebar;
