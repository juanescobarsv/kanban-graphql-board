import { useState } from "react";
import MenuIcon from "./SidebarMenuIcon";
import { onActivateKey } from "../../utils/a11y";
import { applyTheme, getStoredTheme, saveTheme, type Theme } from "../../utils/theme";

const ThemeToggle = () => {
	const [theme, setTheme] = useState<Theme>(() =>
		document.documentElement.dataset.theme === "light" ? "light" : getStoredTheme(),
	);
	const next: Theme = theme === "dark" ? "light" : "dark";
	const label = `Switch to ${next} theme`;

	const toggle = () => {
		applyTheme(next);
		saveTheme(next);
		setTheme(next);
	};

	return (
		<div
			onClick={toggle}
			onKeyDown={onActivateKey(toggle)}
			className='theme-toggle'
			role='button'
			tabIndex={0}
			aria-label={label}
			title={label}
		>
			<MenuIcon iconName={theme === "dark" ? "sun" : "moon"} />
		</div>
	);
};

export default ThemeToggle;
