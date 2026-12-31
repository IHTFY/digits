import assert from 'node:assert/strict';
import test from 'node:test';
import { shareText } from '../src/lib/share.js';

const day = new Date(2026, 11, 31);
/** @param {number[]} stars */
const text = (stars) => shareText(stars, day, 'en-US');

test('a perfect, a middling, and an empty day read as expected', () => {
	assert.equal(
		text([3, 3, 3, 3, 3]),
		`Digits · Dec 31
🟩🟩🟩🟩🟩
🟩🟩🟩🟩🟩
🟩🟩🟩🟩🟩
⭐ 15/15 · Genius
https://digits.ihtfy.com`
	);
	assert.equal(
		text([3, 1, 3, 3, 2]),
		`Digits · Dec 31
🟩⬛🟩🟩⬛
🟩⬛🟩🟩🟨
🟩🟧🟩🟩🟨
⭐ 12/15 · Great
https://digits.ihtfy.com`
	);
	assert.equal(
		text([0, 0, 0, 0, 0]),
		`Digits · Dec 31
⬛⬛⬛⬛⬛
⬛⬛⬛⬛⬛
⬛⬛⬛⬛⬛
⭐ 0/15 · Beginner
https://digits.ihtfy.com`
	);
});

test('the date follows the locale', () => {
	assert.match(shareText([3, 3, 3, 3, 3], day, 'en-GB'), /^Digits · 31 Dec\n/);
});

test('every result uses only emoji any phone draws in color, and fits one post', () => {
	for (let code = 0; code < 4 ** 5; code++) {
		const result = text([0, 1, 2, 3, 4].map((place) => Math.floor(code / 4 ** place) % 4));
		const symbols = result.match(/[^\x20-\x7e\n·]/gu) ?? [];
		for (const symbol of symbols) assert.match(symbol, /^\p{Emoji_Presentation}$/u);
		// A post counts an emoji as 2 characters and a link as 23. `length` counts 1 or 2 per emoji.
		const words = result.replace(/https:\S+/, '');
		assert.ok(words.length + symbols.length + 23 < 280);
	}
});
