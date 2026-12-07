import MenuIcon from "./SidebarMenuIcon";
import { onActivateKey } from "../../utils/a11y";

interface SidebarItemProps {
	iconName: string;
	isSelected?: boolean;
	/** A link that goes nowhere in this demo: shows a "Placeholder" tooltip on hover and focus. */
	placeholder?: boolean;
	label: string;
	onClick?: () => void;
}

const SidebarItem = ({
	iconName,
	isSelected = false,
	placeholder = false,
	label,
	onClick,
}: SidebarItemProps) => {
	const itemClasses = [
		"sidebar-item",
		isSelected ? "sidebar-item--selected" : "",
		placeholder ? "sidebar-item--placeholder" : "",
	]
		.filter(Boolean)
		.join(" ");
	const iconFillColor = isSelected ? "var(--color-primary-4)" : "var(--color-neutral-2)";
	const tipId = `sidebar-tip-${label.toLowerCase().replace(/\s+/g, "-")}`;
	const handleClick = placeholder ? undefined : onClick;

	return (
		<div
			className={itemClasses}
			onClick={handleClick}
			onKeyDown={onActivateKey(handleClick)}
			role='button'
			tabIndex={0}
			aria-disabled={placeholder || undefined}
			aria-describedby={placeholder ? tipId : undefined}
		>
			<div className='sidebar-item__icon'>
				<MenuIcon iconName={iconName} fill={iconFillColor} />
			</div>
			<span className='sidebar-item__label'>{label}</span>
			{placeholder && (
				<span id={tipId} role='tooltip' className='sidebar-item__tip'>
					Placeholder<span className='visually-hidden'>: this link does nothing in the demo</span>
				</span>
			)}
		</div>
	);
};

export default SidebarItem;
