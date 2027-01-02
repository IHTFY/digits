import { test, expect } from '@playwright/test';

/** @param {import('@playwright/test').Page} page */
async function layout(page) {
	await page.goto('/');
	await expect(page.locator('.target-number')).not.toBeEmpty();
	return page.evaluate(() => {
		const box = document.querySelector('[data-ad-size]');
		const board = document.querySelector('.board')?.getBoundingClientRect();
		let gap = Infinity;
		if (box) {
			const ad = box.getBoundingClientRect();
			for (const control of document.querySelectorAll('.app-shell button, .app-shell a, .board')) {
				const bounds = control.getBoundingClientRect();
				const dx = Math.max(bounds.left - ad.right, ad.left - bounds.right, 0);
				const dy = Math.max(bounds.top - ad.bottom, ad.top - bounds.bottom, 0);
				gap = Math.min(gap, Math.hypot(dx, dy));
			}
		}
		return {
			size: box?.getAttribute('data-ad-size') ?? null,
			gap,
			board: [board?.width, board?.height],
			scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight]
		};
	});
}

// WebKit sends the page's requests through the service worker once it controls
// the page, and then page.route no longer sees them, so the real loader would load.
test.use({ serviceWorkers: 'block' });

/** @type {[number, number, string | null][]} */
const sizes = [
	[1280, 800, null],
	[1536, 864, '160x600'],
	[1920, 1080, '300x600']
];

for (const [width, height, size] of sizes) {
	test(`the ad beside the game at ${width}×${height} keeps 150 px from it without shrinking it`, async ({
		page
	}) => {
		// A stand-in for the loader that accepts or rejects every ad-free token.
		let accept = true;
		await page.route('https://ihtfy.com/**', (route) =>
			route.fulfill({
				contentType: 'text/javascript',
				body: `window.ihtfyAds = { show() {}, adFree: async () => ${accept} };`
			})
		);
		await page.setViewportSize({ width, height });
		const withAd = await layout(page);
		expect(withAd.size).toBe(size);
		expect(withAd.scroll).toEqual([width, height]);
		if (size) expect(withAd.gap).toBeGreaterThanOrEqual(150);

		// An ad-free buyer gets no box and the same board, once the loader has checked the token too.
		await page.addInitScript(() => localStorage.setItem('ihtfy-ad-free', 'token'));
		const buyer = await layout(page);
		expect(buyer.size).toBeNull();
		expect(buyer.board).toEqual(withAd.board);
		await page.waitForFunction(() => window.ihtfyAds);
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
		await expect(page.locator('[data-ad-size]')).toHaveCount(0);

		// A token the loader rejects brings the box back.
		accept = false;
		await page.reload();
		if (size) await expect(page.locator('[data-ad-size]')).toHaveAttribute('data-ad-size', size);
		else await expect(page.locator('[data-ad-size]')).toHaveCount(0);
	});
}

test('hiding the play rail mid-session clears --play-ad-right so instructions stay on screen across resizes', async ({
	page
}) => {
	await page.route('https://ihtfy.com/**', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			body: 'window.ihtfyAds = { show() {}, adFree: async () => true };'
		})
	);
	await page.setViewportSize({ width: 1536, height: 864 });
	await page.goto('/');
	await expect(page.locator('[data-ad-size="160x600"]')).toBeVisible();
	await expect
		.poll(() =>
			page.evaluate(() => document.documentElement.style.getPropertyValue('--play-ad-right'))
		)
		.not.toBe('');

	// Simulate the shared ad loader hiding the rail on a mid-session purchase before focus/storage fires.
	await page.evaluate(() => {
		const aside = /** @type {HTMLElement | null} */ (document.querySelector('aside.play-ad'));
		aside?.style.setProperty('display', 'none', 'important');
	});
	// Observing the aside clears --play-ad-right immediately, before any viewport resize.
	await expect
		.poll(() =>
			page.evaluate(() => document.documentElement.style.getPropertyValue('--play-ad-right'))
		)
		.toBe('');

	await page.setViewportSize({ width: 1500, height: 864 });

	// --play-ad-right must stay cleared rather than collapsing dialog#instructions to clientWidth + 150px.
	await expect
		.poll(() =>
			page.evaluate(() => document.documentElement.style.getPropertyValue('--play-ad-right'))
		)
		.toBe('');

	// Opening How to Play must show the dialog centered and fully on screen.
	await page.getByRole('button', { name: 'Menu' }).click();
	await page.getByRole('button', { name: 'How to Play' }).click();
	const dialog = page.locator('dialog#instructions');
	await expect(dialog).toBeVisible();
	const box = await dialog.boundingBox();
	expect(box).not.toBeNull();
	expect(box?.width ?? 0).toBeGreaterThan(200);
	expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
	const centerX = (box?.x ?? 0) + (box?.width ?? 0) / 2;
	expect(Math.abs(centerX - 750)).toBeLessThan(20);
	await page.keyboard.press('Escape');

	// Returning to the tab with a newly stored ad-free token unmounts the rail cleanly.
	await page.evaluate(() => {
		localStorage.setItem('ihtfy-ad-free', 'token');
		window.dispatchEvent(new Event('focus'));
	});
	await expect(page.locator('aside.play-ad')).toHaveCount(0);

	// Clearing site data after confirmation keeps the rail unmounted for the life of the page.
	await page.waitForFunction(() => window.ihtfyAds);
	await page.evaluate(() => {
		localStorage.removeItem('ihtfy-ad-free');
		window.dispatchEvent(new Event('focus'));
	});
	await expect(page.locator('aside.play-ad')).toHaveCount(0);
});

/** @param {import('@playwright/test').Page} page */
const getAdShows = (page) =>
	page.evaluate(() => {
		const win = /** @type {Window & { __adShows?: string[] }} */ (/** @type {unknown} */ (window));
		return win.__adShows ?? [];
	});

test('a rejected mid-session token keeps the existing play rail mounted without requesting a second ad', async ({
	page
}) => {
	await page.route('https://ihtfy.com/**', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			body: `
				window.__adShows = [];
				window.__adFreeChecks = 0;
				window.ihtfyAds = {
					show(box, key) { window.__adShows.push(key); },
					adFree: async () => { window.__adFreeChecks += 1; return false; }
				};
			`
		})
	);
	await page.setViewportSize({ width: 1536, height: 864 });
	await page.goto('/');
	await expect(page.locator('aside.play-ad')).toBeVisible();
	await page.keyboard.press('Tab');
	const getChecks = () =>
		page.evaluate(() => {
			const win = /** @type {Window & { __adFreeChecks?: number }} */ (
				/** @type {unknown} */ (window)
			);
			return win.__adFreeChecks ?? 0;
		});
	await expect.poll(() => getAdShows(page)).toEqual(['play/1']);

	await page.evaluate(() => {
		localStorage.setItem('ihtfy-ad-free', 'invalid-token');
		window.dispatchEvent(new Event('focus'));
	});
	await expect.poll(getChecks).toBe(1);
	await expect(page.locator('aside.play-ad')).toBeVisible();
	expect(await getAdShows(page)).toEqual(['play/1']);
});

test('a failed mid-session check hides the play rail and keeps it hidden across puzzle switches', async ({
	page
}) => {
	await page.route('https://ihtfy.com/**', (route) =>
		route.fulfill({ contentType: 'text/javascript', body: '' })
	);
	await page.setViewportSize({ width: 1536, height: 864 });
	await page.goto('/');
	await expect(page.locator('aside.play-ad')).toBeVisible();

	await page.evaluate(() => {
		localStorage.setItem('ihtfy-ad-free', 'token');
		window.dispatchEvent(new Event('focus'));
	});
	await expect(page.locator('aside.play-ad')).toHaveCount(0);

	await page.locator('.puzzle-tab').nth(1).click();
	await expect(page.locator('aside.play-ad')).toHaveCount(0);
});

test('resizing across a breakpoint during a pending mid-session check drops the new box until verified', async ({
	page
}) => {
	await page.route('https://ihtfy.com/**', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			body: `
				window.__adShows = [];
				window.__resolveAdFree = null;
				window.ihtfyAds = {
					show(box, key) { window.__adShows.push(key); },
					adFree: () => new Promise((resolve) => { window.__resolveAdFree = resolve; })
				};
			`
		})
	);
	await page.setViewportSize({ width: 1536, height: 864 });
	await page.goto('/');
	await expect(page.locator('aside.play-ad')).toBeVisible();
	await page.keyboard.press('Tab');
	await expect.poll(() => getAdShows(page)).toEqual(['play/1']);

	await page.evaluate(() => {
		localStorage.setItem('ihtfy-ad-free', 'pending-token');
		window.dispatchEvent(new Event('focus'));
	});
	await page.waitForFunction(() =>
		Boolean(
			/** @type {Window & { __resolveAdFree?: unknown }} */ (/** @type {unknown} */ (window))
				.__resolveAdFree
		)
	);

	// Crossing from 160x600 to 300x600 during the pending check must hide the rail and not call show().
	await page.setViewportSize({ width: 1920, height: 1080 });
	await expect(page.locator('aside.play-ad')).toHaveCount(0);
	expect(await getAdShows(page)).toEqual(['play/1']);

	// Once rejected, one 300x600 box mounts.
	await page.evaluate(() => {
		const win = /** @type {Window & { __resolveAdFree?: (v: boolean) => void }} */ (
			/** @type {unknown} */ (window)
		);
		win.__resolveAdFree?.(false);
	});
	await expect(page.locator('[data-ad-size="300x600"]')).toBeVisible();
});
