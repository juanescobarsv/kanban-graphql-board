import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddButton, SwitchButton } from "./Button";

describe("icon buttons are accessible", () => {
	it("AddButton has a name and works with Enter and Space", async () => {
		const onClick = vi.fn();
		render(<AddButton onClick={onClick} />);
		const btn = screen.getByRole("button", { name: "Add task" });
		btn.focus();
		await userEvent.keyboard("{Enter}");
		await userEvent.keyboard(" ");
		expect(onClick).toHaveBeenCalledTimes(2);
	});

	it("SwitchButton exposes the selected view", async () => {
		const onSelect = vi.fn();
		render(<SwitchButton onSelect={onSelect} />);
		expect(screen.getByRole("button", { name: "Board view" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		expect(screen.getByRole("button", { name: "Table view" })).toHaveAttribute(
			"aria-pressed",
			"false",
		);
		await userEvent.click(screen.getByRole("button", { name: "Table view" }));
		expect(onSelect).toHaveBeenCalledWith("menu");
		expect(screen.getByRole("button", { name: "Table view" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
	});
});
