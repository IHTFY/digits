/**
 * Get the date as an integer for use as a seed
 * @param {Date} [date] The local calendar date
 * @returns {number} The date as a number YYYYMMDD
 */
const getDateSeed = (date = new Date()) => {
	return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
};

/**
 * Preserve the original zero-based-month seed for daily number lists.
 * @param {Date} [date]
 * @returns {number}
 */
const getLegacyDateSeed = (date = new Date()) => getDateSeed(date) - 100;

/**
 * A seeded PRNG
 * @param {number} a a seed number
 * @returns {() => number} a PRNG starting with the seeded random
 */
const mulberry32 = (a) => {
	return () => {
		let t = (a += 0x6d2b79f5);
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

/**
 * The day this page's puzzles belong to. A game left open past midnight keeps it. Noon, so it
 * stays the same day if the device changes time zone.
 */
const puzzleDay = new Date();
puzzleDay.setHours(12, 0, 0, 0);

/* Daily puzzle randomness uses the historical seed for compatibility. */
const dateRandom = mulberry32(getLegacyDateSeed(puzzleDay));

/**
 * Get a random element from an array
 * @template T
 * @param {T[]} arr
 * @returns {T}
 */
const pickRandom = (arr) => arr[Math.floor(dateRandom() * arr.length)];

/**
 * Get n random elements from an array
 * @template T
 * @param {T[]} arr
 * @param {number} n
 * @returns {T[]}
 */
const getNRandElements = (arr, n) => {
	const shuffled = [...arr];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(dateRandom() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	return shuffled.slice(0, n);
};

const LEVELS = ['Beginner', 'Moving Up', 'Solid', 'Nice', 'Great', 'Amazing', 'Genius'];

/**
 * The title for a day's total stars out of 15
 * @param {number} totalStars
 * @returns {string}
 */
const levelFor = (totalStars) => {
	const index = totalStars >= 14 ? totalStars - 9 : Math.floor(totalStars / 3);
	return LEVELS[index];
};

export { getDateSeed, getLegacyDateSeed, getNRandElements, levelFor, pickRandom, puzzleDay };
