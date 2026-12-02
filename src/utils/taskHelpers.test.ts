import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	convertPointEstimateToNumber,
	formatDueDateForCard,
	getPointEstimateEnum,
	getTagColors,
	moveTask,
} from "./taskHelpers";
import { task } from "../test/fixtures";

describe("point estimates", () => {
	it.each([
		[0, "ZERO"],
		[1, "ONE"],
		[2, "TWO"],
		[4, "FOUR"],
		[8, "EIGHT"],
	] as const)("maps %s to %s and back", (n, e) => {
		expect(getPointEstimateEnum(n)).toBe(e);
		expect(convertPointEstimateToNumber(e)).toBe(n);
	});

	it("falls back to ZERO for unknown numbers", () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		expect(getPointEstimateEnum(3)).toBe("ZERO");
	});

	it("returns null for missing estimates", () => {
		expect(convertPointEstimateToNumber(null)).toBeNull();
		expect(convertPointEstimateToNumber(undefined)).toBeNull();
	});
});

describe("getTagColors", () => {
	it("gives every known tag its own colors", () => {
		const tags = ["IOS", "ANDROID", "REACT", "NODE_JS", "RAILS"] as const;
		const bgs = tags.map((t) => getTagColors(t).backgroundColor);
		expect(new Set(bgs).size).toBe(tags.length);
	});

	it("uses the neutral fallback for an unknown tag", () => {
		expect(getTagColors("OTHER" as never).backgroundColor).toBe("var(--color-neutral-4)");
	});
});

describe("formatDueDateForCard", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2031, 5, 15, 10, 0, 0)); // local time, calendar-independent
	});
	afterEach(() => vi.useRealTimers());

	it("handles a missing date", () => {
		expect(formatDueDateForCard(null)).toBe("N/A");
		expect(formatDueDateForCard(undefined)).toBe("N/A");
	});

	it("labels today and yesterday", () => {
		expect(formatDueDateForCard(new Date(2031, 5, 15, 23, 0))).toBe("TODAY");
		expect(formatDueDateForCard(new Date(2031, 5, 14, 1, 0))).toBe("YESTERDAY");
	});

	it("formats other dates as DAY MONTH, YEAR", () => {
		expect(formatDueDateForCard(new Date(2031, 11, 3))).toBe("3 DECEMBER, 2031");
		expect(formatDueDateForCard(new Date(2031, 5, 16))).toBe("16 JUNE, 2031");
	});
});

describe("moveTask", () => {
	const a = task(1, { status: "TODO" });
	const b = task(2, { status: "TODO" });
	const c = task(3, { status: "DONE" });

	it("changes status when dropped on another column, leaving others untouched", () => {
		const out = moveTask([a, b, c], "t1", "DONE", "TODO", "DONE");
		expect(out?.map((t) => [t.id, t.status])).toEqual([
			["t1", "DONE"],
			["t2", "TODO"],
			["t3", "DONE"],
		]);
		expect(a.status).toBe("TODO"); // input not mutated
	});

	it("reorders within a column, keeping other columns", () => {
		const out = moveTask([a, b, c], "t1", "t2", "TODO", "TODO");
		expect(out?.map((t) => t.id)).toEqual(["t3", "t2", "t1"]);
	});

	it("returns null when nothing changes", () => {
		expect(moveTask([a, b], "t1", "t1", "TODO", "TODO")).toBeNull();
		expect(moveTask([a, b], "t1", "missing", "TODO", "TODO")).toBeNull();
	});
});
