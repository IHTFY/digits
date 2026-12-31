import { test, expect } from '@playwright/test';
import { createStep, combine } from '../../src/lib/game.js';

test.use({ serviceWorkers: 'block' });

/**
 * Finishes the day with every solution shown. The ad loader only counts how often it is asked for an ad.
 * @param {import('@playwright/test').Page} page
 */
async function finishTheDay(page) {
	await page.route('https://ihtfy.com/ads/v1.js', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			body: `window.ihtfyAds = {
	show() {
		const root = document.documentElement;
		root.dataset.ads = String(Number(root.dataset.ads ?? 0) + 1);
	},
	adFree: async () => false
};`
		})
	);
	await page.goto('/?adtest=on');
	await expect(page.locator('.target-number')).not.toBeEmpty();
	for (let index = 0; index < 5; index++) {
		await expect(resultsButton(page)).toHaveCount(0);
		await page.locator('.puzzle-tab').nth(index).click();
		await page.getByRole('button', { name: 'Show Solution' }).click();
	}
}

/** @param {import('@playwright/test').Page} page */
const resultsButton = (page) => page.getByRole('button', { name: 'Results', exact: true });

/**
 * The results are open with Share, and without an ad box.
 * @param {import('@playwright/test').Page} page
 */
async function expectResultsWithoutAd(page) {
	await expect(page.getByRole('heading', { name: 'All puzzles done' })).toBeFocused();
	await expect(page.getByRole('button', { name: 'Share' })).toBeVisible();
	await expect(page.locator('.results-screen aside')).toHaveCount(0);
}

test('after Review puzzles, Results opens the results again, with no second ad', async ({
	page
}) => {
	await page.setViewportSize({ width: 360, height: 640 });
	await finishTheDay(page);
	await expect(page.locator('html')).toHaveAttribute('data-ads', '1');
	for (let round = 0; round < 2; round++) {
		await page.getByRole('button', { name: 'Review puzzles' }).click();
		await expect(page.locator('.board')).toBeVisible();
		await resultsButton(page).click();
		await expectResultsWithoutAd(page);
	}
	await expect(page.locator('html')).toHaveAttribute('data-ads', '1');
});

test('the button waits for the results to open by themselves', async ({ page }) => {
	await page.clock.install({ time: new Date('2026-10-01T12:00:00Z') });
	await page.clock.pauseAt(new Date('2026-10-01T12:00:01Z'));
	await finishTheDay(page);
	await expect(page.locator('.solution-label')).toBeVisible();
	await page.clock.runFor(1100);
	await expect(resultsButton(page)).toHaveCount(0);
	await expect(page.locator('.results')).toHaveCount(0);
	await page.clock.runFor(200);
	await page.getByRole('button', { name: 'Review puzzles' }).click();
	await expect(resultsButton(page)).toBeVisible();
});

test('after reopening the page the same day, Results opens the results, with no ad', async ({
	page
}) => {
	await page.setViewportSize({ width: 360, height: 640 });
	await finishTheDay(page);
	await expect(page.locator('.results')).toBeVisible();
	await page.clock.install();
	await page.reload();
	await resultsButton(page).click();
	await expectResultsWithoutAd(page);
	await page.getByRole('button', { name: 'Review puzzles' }).click();
	await expect(resultsButton(page)).toBeVisible();
	// The results don't come up by themselves afterwards.
	await page.clock.runFor(3000);
	await expect(page.locator('.results')).toHaveCount(0);
	await expect(page.locator('html')).not.toHaveAttribute('data-ads');
});

/** A day finished with one puzzle solved, which keeps its Show Solution button, and four revealed. */
function finishedDay() {
	const numList = [1, 2, 4, 5, 10, 25];
	const solved = {
		numList,
		target: 72,
		stars: 0,
		distance: 47,
		history: [createStep(numList)],
		revealed: false,
		solution: ['25 - 1 = 24', '5 - 2 = 3', '24 × 3 = 72']
	};
	const revealed = { ...structuredClone(solved), revealed: true };
	combine(solved, 5, 'minus', 0);
	combine(solved, 3, 'minus', 1);
	combine(solved, 5, 'times', 3);
	return [solved, revealed, revealed, revealed, revealed];
}

const sizes = [
	[320, 568],
	[360, 540],
	[360, 640],
	[412, 915],
	[568, 320],
	[667, 375],
	[1280, 800]
];
for (const [width, height] of sizes) {
	test(`the Results button moves nothing and takes no other control's taps at ${String(width)}×${String(height)}`, async ({
		page
	}) => {
		// The stars animate in, which would read as movement.
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.setViewportSize({ width, height });
		await page.route('https://ihtfy.com/ads/v1.js', (route) => route.abort());
		await page.addInitScript((day) => {
			const date = new Date();
			const key = date.getFullYear() * 10000 + date.getMonth() * 100 + date.getDate();
			localStorage.setItem(String(key), JSON.stringify(day));
		}, finishedDay());
		await page.goto('/?adtest=on');
		await expect(page.locator('.progress-label')).toContainText('Moving Up');
		await expect(page.getByRole('button', { name: 'Show Solution' })).toBeVisible();
		const button = resultsButton(page);
		await expect(button).toBeInViewport({ ratio: 1 });
		for (const fontSize of [16, 24]) {
			const measured = await button.evaluate((element, fontSize) => {
				document.documentElement.style.fontSize = `${String(fontSize)}px`;
				const boxes = () =>
					[...document.querySelectorAll('.board *')]
						.filter((other) => other.checkVisibility() && !element.contains(other))
						.map((other) => {
							const { y, width, height } = other.getBoundingClientRect();
							return [other.className, y, width, height].join(' ');
						});
				// Points all over every other control, where a tap must not land on Results.
				const stolen = [...document.querySelectorAll('.board button')]
					.filter((other) => other !== element && other.checkVisibility())
					.filter((other) => {
						const box = other.getBoundingClientRect();
						return [0.1, 0.3, 0.5, 0.7, 0.9].some((across) =>
							[0.1, 0.3, 0.5, 0.7, 0.9].some((down) =>
								element.contains(
									document.elementFromPoint(
										box.left + box.width * across,
										box.top + box.height * down
									)
								)
							)
						);
					})
					.map((other) => other.className);
				const tap = element.getBoundingClientRect().height;
				const row = /** @type {HTMLElement} */ (element.parentElement);
				const spill = row.scrollWidth - row.clientWidth;
				const withButton = boxes();
				element.style.display = 'none';
				const without = boxes();
				element.style.display = '';
				return { tap, spill, stolen, withButton, without };
			}, fontSize);
			expect(measured.tap).toBeGreaterThanOrEqual(40);
			expect(measured.spill).toBeLessThanOrEqual(0);
			expect(measured.stolen).toEqual([]);
			expect(measured.withButton).toEqual(measured.without);
		}
	});
}
