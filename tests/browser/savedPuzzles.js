/** @typedef {import('../../src/lib/game.js').Puzzle} Puzzle */

/**
 * The puzzles in a save this test wrote or the game stored.
 * @param {string | null} saved
 */
export function parsePuzzles(saved) {
	/** @type {unknown} */
	const puzzles = JSON.parse(saved ?? 'null');
	return /** @type {Puzzle[]} */ (puzzles);
}
