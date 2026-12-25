import { useState } from "react";
import MenuIcon from "./SidebarMenuIcon";
import Avatar from "../ui-elements/Avatar";
import UserProfilePopover from "./UserProfile";
import ThemeToggle from "./ThemeToggle";
import { onActivateKey } from "../../utils/a11y";

interface TopBarProps {
	/** The name filter, which the filter panel can change too. */
	searchTerm: string;
	onSearchChange: (searchTerm: string) => void;
}

const TopBar = ({ searchTerm, onSearchChange }: TopBarProps) => {
	const [isUserProfilePopoverOpen, setIsUserProfilePopoverOpen] = useState(false);

	const handleClearSearch = () => onSearchChange("");

	const handleUserProfilePopoverOpenChange = (open: boolean) => {
		setIsUserProfilePopoverOpen(open);
	};

	return (
		<header className='top-navigation-bar'>
			<div className='top-navigation-bar__search-container'>
				<div className='search-icon-wrapper'>
					<MenuIcon iconName='search' />
				</div>
				<input
					type='text'
					aria-label='Search tasks'
					placeholder='Search'
					value={searchTerm}
					onChange={(event) => onSearchChange(event.target.value)}
				/>

				<div className='top-navigation-bar__right-section'>
					{searchTerm.length > 0 && (
						<div
							className='clear-search-icon-wrapper'
							onClick={handleClearSearch}
							onKeyDown={onActivateKey(handleClearSearch)}
							role='button'
							tabIndex={0}
							aria-label='Clear search'
						>
							<MenuIcon iconName='close' />
						</div>
					)}
					<ThemeToggle />
					<UserProfilePopover
						isOpen={isUserProfilePopoverOpen}
						onOpenChange={handleUserProfilePopoverOpenChange}
					>
						<button type='button' className='profile-button' aria-label='User profile'>
							<Avatar
								avatarName='Current User'
								size='m'
								className={`avatar ${isUserProfilePopoverOpen ? "avatar--active" : ""}`}
							/>
						</button>
					</UserProfilePopover>
				</div>
			</div>
		</header>
	);
};

export default TopBar;
