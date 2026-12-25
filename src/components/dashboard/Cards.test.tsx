import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import { CardContent } from "./Cards";
import type { Status } from "../../graphql/generated/graphql";
import { task } from "../../test/fixtures";

const RED = "var(--color-primary-3)";
const YELLOW = "var(--color-tertiary-3)";
const GREEN = "var(--color-secondary-3)";
const GREY = "var(--color-neutral-3)";

const dateColor = (dueDate: Date, status: Status = "TODO") => {
	const taskData = task(1, { dueDate, status });
	render(
		<MockedProvider>
			<CardContent
				id='t1'
				title='Task'
				points='2 Points'
				timeTagText='due'
				tags={[]}
				avatarName='Ada'
				avatarText='Ada'
				taskData={taskData}
				onEditTask={vi.fn()}
			/>
		</MockedProvider>,
	);
	return screen.getByText("due").closest<HTMLElement>(".tag")!.style.backgroundColor;
};

describe("due date colour", () => {
	// The clocks go back on this day in New York, so it is 25 hours long there.
	beforeEach(() => {
		vi.stubEnv("TZ", "America/New_York");
		vi.useFakeTimers({ now: new Date(2026, 10, 1, 12), toFake: ["Date"] });
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllEnvs();
	});

	it.each([
		["yesterday", 0, RED],
		["today", 1, YELLOW],
		["tomorrow, after a 25-hour day", 2, YELLOW],
		["in two days", 3, GREEN],
	])("due %s", (_when, day, color) => {
		expect(dateColor(new Date(2026, 10, day))).toBe(color);
	});

	it.each<Status>(["DONE", "CANCELLED"])("a %s task is never overdue", (status) => {
		expect(dateColor(new Date(2026, 9, 1), status)).toBe(GREY);
	});
});
