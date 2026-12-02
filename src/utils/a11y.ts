import type { KeyboardEvent } from "react";

/** Makes a non-<button> element with role="button" operable with Enter and Space. */
export const onActivateKey =
	(handler?: () => void) =>
	(event: KeyboardEvent<HTMLElement>): void => {
		if (!handler || event.target !== event.currentTarget) return;
		if (event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			handler();
		}
	};
