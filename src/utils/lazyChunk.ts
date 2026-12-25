import { lazy, type ComponentType } from "react";

/** A part of the app could not be downloaded: the network dropped, or a deploy removed the file. */
export class ChunkLoadError extends Error {}

/** React.lazy, with failed downloads marked so the error boundary can tell them from other errors. */
export const lazyChunk = <Props>(load: () => Promise<{ default: ComponentType<Props> }>) =>
	lazy(() =>
		load().catch((error: unknown) => {
			throw new ChunkLoadError(error instanceof Error ? error.message : String(error));
		}),
	);
