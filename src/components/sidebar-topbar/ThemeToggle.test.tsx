import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeToggle from "./ThemeToggle";

afterEach(() => {
	localStorage.clear();
	delete document.documentElement.dataset.theme;
});

describe("ThemeToggle", () => {
	it("switches between dark and light and remembers the choice", async () => {
		render(<ThemeToggle />);
		await userEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
		expect(document.documentElement.dataset.theme).toBe("light");
		expect(localStorage.getItem("kanban-theme")).toBe("light");

		await userEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
		expect(document.documentElement.dataset.theme).toBe("dark");
		expect(localStorage.getItem("kanban-theme")).toBe("dark");
	});

	it("starts from the theme already applied to the page", () => {
		document.documentElement.dataset.theme = "light";
		render(<ThemeToggle />);
		expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
	});
});
