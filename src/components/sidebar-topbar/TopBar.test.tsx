import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing";
import TopBar from "./TopBar";

describe("TopBar search", () => {
	it("reports each keystroke and can be cleared", async () => {
		const onSearchChange = vi.fn();
		render(
			<MockedProvider>
				<TopBar onSearchChange={onSearchChange} />
			</MockedProvider>,
		);
		const input = screen.getByPlaceholderText("Search");
		await userEvent.type(input, "ab");
		expect(onSearchChange).toHaveBeenNthCalledWith(1, "a");
		expect(onSearchChange).toHaveBeenLastCalledWith("ab");

		const clear = document.querySelector(".clear-search-icon-wrapper")!;
		await userEvent.click(clear);
		expect(input).toHaveValue("");
		expect(onSearchChange).toHaveBeenLastCalledWith("");
	});
});
