export type Theme = "dark" | "light";

const STORAGE_KEY = "kanban-theme";

export function getStoredTheme(): Theme {
	try {
		return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
	} catch {
		return "dark";
	}
}

export function applyTheme(theme: Theme): void {
	document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme: Theme): void {
	try {
		localStorage.setItem(STORAGE_KEY, theme);
	} catch {
		// Private mode or blocked storage: the theme just resets on reload.
	}
}
