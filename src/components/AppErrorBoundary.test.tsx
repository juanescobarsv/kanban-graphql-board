import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorBoundary from "./AppErrorBoundary";

let shouldThrow = true;
const Boom = () => {
	if (shouldThrow) throw new Error("kaboom");
	return <p>recovered</p>;
};

describe("ErrorBoundary", () => {
	it("renders children when nothing throws", () => {
		render(
			<ErrorBoundary>
				<p>fine</p>
			</ErrorBoundary>,
		);
		expect(screen.getByText("fine")).toBeInTheDocument();
	});

	it("shows the error message and lets the user retry", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		shouldThrow = true;
		render(
			<ErrorBoundary>
				<Boom />
			</ErrorBoundary>,
		);
		expect(screen.getByText("Oops!")).toBeInTheDocument();
		expect(screen.getByText("kaboom")).toBeInTheDocument();
		shouldThrow = false;
		await userEvent.click(screen.getByRole("button"));
		expect(screen.getByText("recovered")).toBeInTheDocument();
	});
});
