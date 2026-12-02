import { describe, expect, it, vi } from "vitest";
import type { KeyboardEvent } from "react";
import { onActivateKey } from "./a11y";

const key = (k: string, same = true) => {
	const el = {};
	return {
		key: k,
		target: el,
		currentTarget: same ? el : {},
		preventDefault: vi.fn(),
	} as unknown as KeyboardEvent<HTMLElement>;
};

describe("onActivateKey", () => {
	it.each(["Enter", " "])("calls the handler for %j", (k) => {
		const h = vi.fn();
		const e = key(k);
		onActivateKey(h)(e);
		expect(h).toHaveBeenCalledOnce();
		expect(e.preventDefault).toHaveBeenCalled();
	});

	it("ignores other keys, keys from nested elements and a missing handler", () => {
		const h = vi.fn();
		onActivateKey(h)(key("a"));
		onActivateKey(h)(key("Enter", false));
		onActivateKey(undefined)(key("Enter"));
		expect(h).not.toHaveBeenCalled();
	});
});
