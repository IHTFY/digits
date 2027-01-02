<script>
	import {
		PLAY_AD_SIZES,
		PLAY_AD_SLOT,
		adFreeTokens,
		checkAdFree,
		mayBeAdFree,
		playAdDue,
		showPlayAd
	} from '#lib/ads.js';
	import { currentPuzzleIndex } from '#lib/stores.js';
	import { MediaQuery } from 'svelte/reactivity';

	/** @type {{ children: import('svelte').Snippet }} */
	let { children } = $props();

	// A buyer gets no box at all, even before the loader has checked the token.
	// A token the loader rejects brings the box back; a purchase in another tab
	// removes the rail when the player returns.
	let checkedTokens = '';
	/** @type {boolean | null} */
	let checkedAnswer = null;
	// The loader's ad-free CSS rule lasts for the page, so this does too.
	let confirmedBuyer = false;
	let asking = '';
	let again = false;
	let disposed = false;
	let buyer = $state(mayBeAdFree());

	/** @param {{ tokens: string, free: boolean }} answer */
	function recordAnswer(answer) {
		if (answer.tokens) {
			checkedTokens = answer.tokens;
			checkedAnswer = answer.free;
		}
		if (answer.free) confirmedBuyer = true;
	}

	/**
	 * @param {string} held
	 * @param {{ tokens: string, free: boolean } | null} answer
	 */
	function finishCheck(held, answer) {
		if (asking === held) asking = '';
		const retry = again;
		again = false;
		if (answer) recordAnswer(answer);
		else if (adFreeTokens()) buyer = true;
		if (answer || retry) recheckBuyer();
	}

	/** @param {string} held */
	function requestCheck(held) {
		if (asking) {
			if (held !== asking) again = true;
			return;
		}
		asking = held;
		checkAdFree().then((answer) => finishCheck(held, answer));
	}

	/** @param {string} held */
	function checkPending(held) {
		// Keep an already-mounted rail in place while checking a newly detected token so a
		// rejected token does not unmount and immediately request another ad.
		if (!box) buyer = true;
		requestCheck(held);
	}

	function recheckBuyer() {
		if (disposed) return;
		if (confirmedBuyer) {
			buyer = true;
			return;
		}
		const held = adFreeTokens();
		if (!held) {
			buyer = false;
			return;
		}
		if (held === checkedTokens && checkedAnswer !== null) {
			buyer = checkedAnswer;
			return;
		}
		checkPending(held);
	}

	$effect(() => {
		disposed = false;
		recheckBuyer();
		const onReturn = () => {
			if (document.visibilityState === 'visible') recheckBuyer();
		};
		const onStorage = (/** @type {StorageEvent} */ event) => {
			if (event.key === 'ihtfy-ad-free' || event.key === null) recheckBuyer();
		};
		addEventListener('focus', recheckBuyer);
		addEventListener('online', recheckBuyer);
		addEventListener('storage', onStorage);
		document.addEventListener('visibilitychange', onReturn);
		return () => {
			disposed = true;
			removeEventListener('focus', recheckBuyer);
			removeEventListener('online', recheckBuyer);
			removeEventListener('storage', onStorage);
			document.removeEventListener('visibilitychange', onReturn);
		};
	});

	const queries = PLAY_AD_SIZES.map((placement) => new MediaQuery(placement.query));
	const size = $derived(buyer ? undefined : PLAY_AD_SIZES.find((_, i) => queries[i].current)?.size);
	const [width, height] = $derived(size?.split('x') ?? []);

	// Opening another puzzle a minute or more after the last ad was placed
	// gives a new box, so a new ad. Puzzles can take seconds, and the ad never
	// changes on a timer.
	let round = $state(0);
	$effect(() => {
		/** @type {number | undefined} */
		let previous;
		return currentPuzzleIndex.subscribe((index) => {
			if (previous !== undefined && index !== previous && !asking && playAdDue()) round++;
			previous = index;
		});
	});

	/** @type {HTMLElement | undefined} */
	let aside = $state();
	/** @type {HTMLElement | undefined} */
	let box = $state();
	let opened = 0;
	$effect(() => {
		if (!box) return;
		if (asking) {
			buyer = true;
			return;
		}
		showPlayAd(box, `play/${++opened}`);
	});

	// The instructions dialog and its backdrop stop 150 px short of the ad.
	$effect(() => {
		if (!aside || !box) return;
		const ad = box;
		const root = document.documentElement;
		const track = () => {
			// The loader hides the aside once it confirms an ad-free purchase.
			if (!ad.getClientRects().length) {
				root.style.removeProperty('--play-ad-right');
				return;
			}
			root.style.setProperty(
				'--play-ad-right',
				`${Math.round(root.clientWidth - ad.getBoundingClientRect().left + 150)}px`
			);
		};
		// The root resizes with the window and scrollbars; the aside resizes if the loader hides it.
		const observer = new ResizeObserver(track);
		observer.observe(root);
		observer.observe(aside);
		addEventListener('resize', track);
		return () => {
			observer.disconnect();
			removeEventListener('resize', track);
			root.style.removeProperty('--play-ad-right');
		};
	});
</script>

<div class="play-frame" class:with-ad={size}>
	{@render children()}
	{#if size}
		{#key `${size}/${round}`}
			<!-- Beside the game, 170px from its nearest button; the box keeps its size whether or not an ad fills it. -->
			<aside bind:this={aside} class="play-ad" class:narrow={size === '160x600'}>
				<div class="play-ad-row">
					<p>Advertisements</p>
					<a href="https://ihtfy.com/privacy/" target="_blank" rel="noopener">Privacy</a>
				</div>
				<div
					bind:this={box}
					style:width="{width}px"
					style:height="{height}px"
					style:min-height="{height}px"
					data-ad-slot={PLAY_AD_SLOT}
					data-ad-size={size}
				></div>
			</aside>
		{/key}
	{/if}
</div>
