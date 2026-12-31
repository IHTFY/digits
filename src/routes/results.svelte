<script>
	import { adForScreen, confirmAdFree, mayBeAdFree } from '#lib/ads.js';
	import { share, shareText } from '#lib/share.js';
	import { puzzleData } from '#lib/stores.js';
	import { getDateSeed, levelFor } from '#lib/utils.js';
	import { Check, Share2 } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import AdSlot from './adSlot.svelte';

	/** @type {{ withAd: boolean, onreview: () => void }} */
	let { withAd, onreview } = $props();

	// A buyer gets no box at all, even before the loader has checked the token.
	// A token the loader rejects brings the box back.
	const held = mayBeAdFree();
	let buyer = $state(held);
	if (held) confirmAdFree().then((free) => (buyer = free));
	const ad = $derived(withAd ? adForScreen('results', buyer) : null);

	const totalStars = $derived($puzzleData.reduce((total, puzzle) => total + puzzle.stars, 0));

	let shareLabel = $state('Share');
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let labelTimer;
	async function shareResult() {
		const outcome = await share(shareText($puzzleData.map((puzzle) => puzzle.stars)));
		if (outcome !== 'copied' && outcome !== 'failed') return;
		shareLabel = outcome === 'copied' ? 'Copied' : "Can't copy";
		clearTimeout(labelTimer);
		labelTimer = setTimeout(() => (shareLabel = 'Share'), 2000);
	}

	/** @type {HTMLElement} */
	let heading;
	onMount(() => heading.focus());
</script>

<section class="results" aria-labelledby="results-title">
	<h2 id="results-title" bind:this={heading} tabindex="-1">All puzzles done</h2>
	<p class="results-level"><strong>{levelFor(totalStars)}</strong> · {totalStars} / 15 stars</p>
	<div class="results-actions">
		<button class="results-share" onclick={shareResult}>
			{#if shareLabel === 'Copied'}<Check size={18} />{:else}<Share2 size={18} />{/if}
			{shareLabel}
		</button>
		<button class="outline results-review" onclick={onreview}>Review puzzles</button>
	</div>
	<!-- Outside the button, where every screen reader announces it. -->
	<span class="sr-only" role="status">{shareLabel === 'Share' ? '' : shareLabel}</span>
	{#if ad}<AdSlot adKey={`digits:${getDateSeed()}`} {ad} />{/if}
</section>
