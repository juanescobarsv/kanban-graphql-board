import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ErrorPage, NotFoundPage } from "./AppPages";

describe("static pages", () => {
	it("NotFoundPage links home", () => {
		render(
			<MemoryRouter>
				<NotFoundPage />
			</MemoryRouter>,
		);
		expect(screen.getByText("404")).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
	});

	it("ErrorPage links home", () => {
		render(
			<MemoryRouter>
				<ErrorPage />
			</MemoryRouter>,
		);
		expect(screen.getByText("Something went wrong.")).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
	});
});
