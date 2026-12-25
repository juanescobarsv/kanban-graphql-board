import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing";
import TopBar from "./TopBar";

describe("TopBar search", () => {
	it("reports each keystroke and can be cleared", async () => {
		const onSearchChange = vi.fn();
		const Harness = () => {
			const [term, setTerm] = useState("");
			onSearchChange.mockImplementation(setTerm);
			return (
				<MockedProvider>
					<TopBar searchTerm={term} onSearchChange={onSearchChange} />
				</MockedProvider>
			);
		};
		render(<Harness />);
		const input = screen.getByPlaceholderText("Search");
		await userEvent.type(input, "ab");
		expect(onSearchChange).toHaveBeenNthCalledWith(1, "a");
		expect(onSearchChange).toHaveBeenLastCalledWith("ab");

		const clear = document.querySelector(".clear-search-icon-wrapper")!;
		await userEvent.click(clear);
		expect(input).toHaveValue("");
		expect(onSearchChange).toHaveBeenLastCalledWith("");
	});

	it("shows a name filter that was set elsewhere", () => {
		render(
			<MockedProvider>
				<TopBar searchTerm='flaky' onSearchChange={vi.fn()} />
			</MockedProvider>,
		);
		expect(screen.getByLabelText("Search tasks")).toHaveValue("flaky");
		expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument();
	});
});
