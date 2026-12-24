import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	convertPointEstimateToNumber,
	formatDueDateForCard,
	getPointEstimateEnum,
	getTagColors,
	placeTask,
} from "./taskHelpers";
import { task } from "../test/fixtures";
import type { Status } from "../graphql/generated/graphql";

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

describe("placeTask", () => {
	const a = task(1, { status: "TODO" });
	const b = task(2, { status: "TODO" });
	const c = task(3, { status: "TODO" });
	const d = task(4, { status: "DONE" });
	const all = [a, b, c, d];
	/** Column order after the drop, by id. */
	const orderAfter = (id: string, overId: string, status: Status, below = false) => {
		const place = placeTask(all, id, overId, status, below);
		return all
			.map((t) => (t.id === id ? { ...t, ...place } : t))
			.filter((t) => t.status === status)
			.sort((x, y) => x.position - y.position)
			.map((t) => t.id);
	};

	it("drops into another column above or below the card under it", () => {
		expect(orderAfter("t4", "t2", "TODO")).toEqual(["t1", "t4", "t2", "t3"]);
		expect(orderAfter("t4", "t2", "TODO", true)).toEqual(["t1", "t2", "t4", "t3"]);
		expect(orderAfter("t4", "t1", "TODO")).toEqual(["t4", "t1", "t2", "t3"]);
		expect(orderAfter("t4", "t3", "TODO", true)).toEqual(["t1", "t2", "t3", "t4"]);
	});

	it("drops on a column at its end, or keeps the position when the column is empty", () => {
		expect(orderAfter("t1", "DONE", "DONE")).toEqual(["t4", "t1"]);
		expect(orderAfter("t1", "TODO", "TODO")).toEqual(["t2", "t3", "t1"]);
		expect(placeTask(all, "t1", "BACKLOG", "BACKLOG", false)).toEqual({
			status: "BACKLOG",
			position: 1,
		});
	});

	it("reorders within a column in both directions", () => {
		expect(orderAfter("t1", "t2", "TODO")).toEqual(["t2", "t1", "t3"]);
		expect(orderAfter("t1", "t3", "TODO")).toEqual(["t2", "t3", "t1"]);
		expect(orderAfter("t3", "t1", "TODO")).toEqual(["t3", "t1", "t2"]);
	});

	it("returns null when nothing changes", () => {
		expect(placeTask(all, "t1", "t1", "TODO", false)).toBeNull();
		expect(placeTask(all, "t3", "TODO", "TODO", false)).toBeNull();
		expect(placeTask(all, "t1", "missing", "TODO", false)).toBeNull();
		expect(placeTask(all, "missing", "t1", "TODO", false)).toBeNull();
	});
});
