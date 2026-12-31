import { test, expect } from '@playwright/test';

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

const sizes = [
	[320, 568],
	[360, 640],
	[412, 915],
	[568, 320],
	[667, 375],
	[1280, 800]
];
for (const [width, height] of sizes) {
	test(`the Results button moves nothing and covers no control at ${String(width)}×${String(height)}`, async ({
		page
	}) => {
		await page.setViewportSize({ width, height });
		await finishTheDay(page);
		await page.getByRole('button', { name: 'Review puzzles' }).click();
		const button = resultsButton(page);
		await expect(button).toBeInViewport({ ratio: 1 });
		const measured = await button.evaluate((element) => {
			const boxes = () =>
				[...document.querySelectorAll('.board *')]
					.filter((other) => other.checkVisibility() && !element.contains(other))
					.map((other) => {
						const { x, y, width, height } = other.getBoundingClientRect();
						return [x, y, width, height].map(Math.round).join(' ');
					});
			const tap = element.getBoundingClientRect();
			const covered = [...document.querySelectorAll('button, a')].filter((other) => {
				const box = other.getBoundingClientRect();
				return (
					other !== element &&
					other.checkVisibility() &&
					box.left < tap.right &&
					box.right > tap.left &&
					box.top < tap.bottom &&
					box.bottom > tap.top
				);
			});
			const withButton = boxes();
			element.style.display = 'none';
			const without = boxes();
			return { height: tap.height, covered: covered.length, withButton, without };
		});
		expect(measured.height).toBeGreaterThanOrEqual(40);
		expect(measured.covered).toBe(0);
		expect(measured.withButton).toEqual(measured.without);
	});
}
