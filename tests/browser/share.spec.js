import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

/**
 * Finishes the day with every solution shown, after replacing the share sheet and the clipboard.
 * @param {import('@playwright/test').Page} page
 * @param {{ touch: boolean, sheet: 'opens' | 'closed' | 'fails' }} options
 */
async function finishTheDay(page, options) {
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
			value: (/** @type {ShareData} */ data) => {
				log('shared', data);
				if (sheet === 'opens') return Promise.resolve();
				const name = sheet === 'closed' ? 'AbortError' : 'NotAllowedError';
				return Promise.reject(new DOMException('', name));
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
	await page.getByRole('button', { name: 'Share' }).click();
}

const RESULT = /^Digits · .+\n(⬛{5}\n){3}⭐ 0\/15 · Beginner\nhttps:\/\/digits\.ihtfy\.com$/u;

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

test('a share sheet that fails copies instead', async ({ page }) => {
	await finishTheDay(page, { touch: true, sheet: 'fails' });
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
	expect(await logged(page, 'copied')).toMatch(RESULT);
});

test('a share sheet the player closes does nothing', async ({ page }) => {
	await finishTheDay(page, { touch: true, sheet: 'closed' });
	await expect(page.locator('html')).toHaveAttribute('data-shared');
	await expect(page.getByRole('button', { name: 'Share' })).toBeVisible();
	expect(await logged(page, 'copied')).toBeNull();
});
