import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Sidebar from "./Sidebar";

describe("Sidebar", () => {
	it("marks every link except the dashboard as a placeholder with a tooltip", async () => {
		render(<Sidebar />);
		const buttons = screen.getAllByRole("button");
		expect(buttons).toHaveLength(7);
		const placeholders = buttons.filter((b) => b.getAttribute("aria-disabled") === "true");
		expect(placeholders).toHaveLength(6);
		expect(screen.getAllByRole("tooltip")).toHaveLength(6);

		const calendar = screen.getByRole("button", { name: /CALENDAR/ });
		expect(calendar).toHaveAccessibleDescription(/Placeholder: this link does nothing/);

		const dashboard = screen.getByRole("button", { name: "DASHBOARD" });
		expect(dashboard).not.toHaveAttribute("aria-disabled");
		await userEvent.click(calendar);
		expect(dashboard.className).toContain("sidebar-item--selected");
		expect(calendar.className).not.toContain("sidebar-item--selected");
	});
});
