// Names that crossTab.spec.js adds to the page.
interface Window {
	/** The held storage event that carries tab A's revealed first puzzle. */
	heldReveal: () => StorageEvent | undefined;
	releaseStorageEvents: () => void;
	progressWrites: number;
}
