import { afterEach, describe, expect, it } from "vitest";
import { applyTheme, getStoredTheme, saveTheme } from "./theme";

afterEach(() => {
	localStorage.clear();
	delete document.documentElement.dataset.theme;
});

describe("theme", () => {
	it("defaults to dark and remembers a saved choice", () => {
		expect(getStoredTheme()).toBe("dark");
		saveTheme("light");
		expect(getStoredTheme()).toBe("light");
	});

	it("puts the theme on the root element", () => {
		applyTheme("light");
		expect(document.documentElement.dataset.theme).toBe("light");
	});
});
