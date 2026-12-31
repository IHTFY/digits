import { levelFor } from './utils.js';

const LINK = 'https://digits.ihtfy.com';

/** The day this page's puzzles belong to. A game left open past midnight keeps it. */
const puzzleDay = new Date();

const SQUARES = ['🟧', '🟨', '🟩'];

/**
 * The finished day as text to send: a column of squares per puzzle, as tall as its stars.
 * It names no target, number, or operation, so it gives no puzzle away.
 * @param {number[]} stars Each puzzle's stars, 0 to 3, in order
 * @param {Date} [day]
 * @param {string} [locale] The player's own unless given
 */
export function shareText(stars, day = puzzleDay, locale) {
	const date = day.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
	const rows = [3, 2, 1].map((height) =>
		stars.map((count) => (count >= height ? SQUARES[count - 1] : '⬛')).join('')
	);
	const total = stars.reduce((sum, count) => sum + count, 0);
	return [`Digits · ${date}`, ...rows, `⭐ ${String(total)}/15 · ${levelFor(total)}`, LINK].join(
		'\n'
	);
}

/**
 * Opens the share sheet with `text`.
 * @param {string} text
 * @returns {Promise<'shared' | 'closed' | 'failed'>}
 */
const openSheet = (text) =>
	navigator.share({ text }).then(
		() => 'shared',
		(/** @type {unknown} */ error) =>
			error instanceof DOMException && error.name === 'AbortError' ? 'closed' : 'failed'
	);

/**
 * @param {string} text
 * @returns {Promise<'copied' | 'failed'>}
 */
async function copy(text) {
	try {
		await navigator.clipboard.writeText(text);
		return 'copied';
	} catch {
		return 'failed';
	}
}

/**
 * Sends `text` with the share sheet on a touch device, and copies it anywhere else or when the
 * sheet fails.
 * @param {string} text
 */
export async function share(text) {
	// Browsers without a share sheet leave navigator.share out.
	const sheet = 'share' in navigator && matchMedia('(pointer: coarse)').matches;
	const outcome = sheet ? await openSheet(text) : 'failed';
	return outcome === 'failed' ? copy(text) : outcome;
}
