import { test, expect } from '@playwright/test';
import { createStep, combine } from '../../src/lib/game.js';

const numList = [1, 2, 4, 5, 10, 25];

function puzzle() {
	return {
		numList: [...numList],
		target: 72,
		stars: 0,
		distance: 47,
		history: [createStep(numList)],
		solution: ['25 - 1 = 24', '5 - 2 = 3', '24 × 3 = 72'],
		revealed: false
	};
}

/** @param {import('@playwright/test').Page} page @param {Record<string, string>} items */
async function openWith(page, items) {
	await page.clock.install({ time: new Date(2026, 9, 1, 12) });
	await page.addInitScript((items) => {
		if (sessionStorage.getItem('seeded')) return;
		sessionStorage.setItem('seeded', '1');
		for (const [key, value] of Object.entries(items)) localStorage.setItem(key, value);
	}, items);
	await page.goto('/');
}

test('one damaged puzzle does not discard progress in the others', async ({ page }) => {
	const games = Array.from({ length: 5 }, puzzle);
	games[0].stars = 4;
	combine(games[1], 0, 'plus', 1);
	await openWith(page, { 'digits:20261001': JSON.stringify(games) });
	// The damaged first puzzle starts as today's fresh puzzle.
	await expect(page.locator('.puzzle-tab')).toHaveText(['51', '72', '72', '72', '72']);
	await page.locator('.puzzle-tab').nth(1).click();
	await expect(page.locator('.equation-row')).toHaveCount(1);
});

test('a save that does not parse falls back to the legacy save', async ({ page }) => {
	const legacy = Array.from({ length: 5 }, puzzle);
	combine(legacy[0], 0, 'plus', 1);
	await openWith(page, {
		'digits:20261001': JSON.stringify(legacy).slice(0, -20),
		20260901: JSON.stringify(legacy)
	});
	await expect(page.locator('.target-number')).toHaveText('72');
	await expect(page.locator('.equation-row')).toHaveCount(1);
	// The repaired save replaces the damaged one.
	await expect
		.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('digits:20261001') ?? 'null')))
		.toEqual(legacy);
});
