import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

/**
 * Finishes the day with every solution shown, after replacing the share sheet and the clipboard.
 * @param {import('@playwright/test').Page} page
 * @param {{ touch: boolean, sheet: 'opens' | 'closed' | 'busy' | 'fails' | 'missing' }} options
 * @param {() => Promise<void>} [beforeSharing]
 */
async function finishTheDay(page, options, beforeSharing) {
	await page.route('https://ihtfy.com/ads/v1.js', (route) => route.abort());
	await page.addInitScript(({ touch, sheet }) => {
		const realMatch = window.matchMedia.bind(window);
		window.matchMedia = (query) =>
			query === '(pointer: coarse)'
				? /** @type {MediaQueryList} */ ({ matches: touch })
				: realMatch(query);
		/** @param {string} name @param {unknown} value */
		const log = (name, value) => (document.documentElement.dataset[name] = JSON.stringify(value));
		Object.defineProperty(navigator, 'share', {
			configurable: true,
			value:
				sheet === 'missing'
					? undefined
					: (/** @type {ShareData} */ data) => {
							log('shared', data);
							if (sheet === 'opens') return Promise.resolve();
							const names = {
								closed: 'AbortError',
								busy: 'InvalidStateError',
								fails: 'NotAllowedError'
							};
							return Promise.reject(new DOMException('', names[sheet]));
						}
		});
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: {
				writeText: (/** @type {string} */ text) => {
					log('copied', text);
					return Promise.resolve();
				}
			}
		});
	}, options);
	await page.goto('/');
	await expect(page.locator('.target-number')).not.toBeEmpty();
	for (let index = 0; index < 5; index++) {
		await page.locator('.puzzle-tab').nth(index).click();
		await page.getByRole('button', { name: 'Show Solution' }).click();
	}
	await beforeSharing?.();
	await page.getByRole('button', { name: 'Share' }).click();
}

const RESULT = /^Digits · .+\n(➖\n){5}0 of 15 stars · Beginner\nhttps:\/\/digits\.ihtfy\.com$/u;

/** @param {import('@playwright/test').Page} page @param {'shared' | 'copied'} name */
const logged = async (page, name) => {
	const value = await page.locator('html').getAttribute(`data-${name}`);
	/** @type {unknown} */
	const parsed = value === null ? null : JSON.parse(value);
	return parsed;
};

test('with a mouse the result is copied and the button says so', async ({ page }) => {
	await finishTheDay(page, { touch: false, sheet: 'opens' });
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
	await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toHaveCount(1);
	expect(await logged(page, 'copied')).toMatch(RESULT);
	expect(await logged(page, 'shared')).toBeNull();
	await expect(page.getByRole('button', { name: 'Share' })).toBeVisible();
});

test('on a touch device the share sheet gets everything as text', async ({ page }) => {
	await finishTheDay(page, { touch: true, sheet: 'opens' });
	await expect(page.locator('html')).toHaveAttribute('data-shared');
	expect(await logged(page, 'shared')).toEqual({ text: expect.stringMatching(RESULT) });
	expect(await logged(page, 'copied')).toBeNull();
});

for (const sheet of /** @type {const} */ (['fails', 'missing']))
	test(`a share sheet that is ${sheet === 'fails' ? 'refused' : 'missing'} copies instead`, async ({
		page
	}) => {
		await finishTheDay(page, { touch: true, sheet });
		await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
		expect(await logged(page, 'copied')).toMatch(RESULT);
	});

for (const sheet of /** @type {const} */ (['closed', 'busy']))
	test(`a share sheet that is ${sheet === 'closed' ? 'closed' : 'already open'} does nothing`, async ({
		page
	}) => {
		await finishTheDay(page, { touch: true, sheet });
		await expect(page.locator('html')).toHaveAttribute('data-shared');
		await expect(page.getByRole('button', { name: 'Share' })).toBeVisible();
		expect(await logged(page, 'copied')).toBeNull();
	});

test('a day finished after midnight is sent with the date of its puzzles', async ({ page }) => {
	await page.clock.setFixedTime(new Date(2026, 5, 14, 23, 50));
	await finishTheDay(page, { touch: false, sheet: 'opens' }, () =>
		page.clock.setFixedTime(new Date(2026, 5, 15, 0, 10))
	);
	await expect(page.locator('html')).toHaveAttribute('data-copied');
	expect(await logged(page, 'copied')).toMatch(/^Digits · Jun 14\n/);
});
