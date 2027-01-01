<script>
	import { currentPuzzleIndex, puzzleData } from '#lib/stores.js';
	import { getDateSeed, levelFor, puzzleDay } from '#lib/utils.js';
	import { mergeSavedGames, parseTabIndex, restoreSavedGame } from '#lib/savedGame.js';
	import { removeOldDays } from '#lib/dayStorage.js';
	import { ChevronRight } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';
	import Operations from './operations.svelte';
	import Puzzle from './puzzle.svelte';
	import PuzzleTab from './puzzleTab.svelte';

	/** @type {{ onresults: (() => void) | undefined }} The Results button shows only when `onresults` is given. */
	let { onresults } = $props();

	let ready = $state(false);
	const dateSeed = getDateSeed(puzzleDay);
	// Namespacing avoids collisions with old numeric keys from a different month.
	const storageKey = `digits:${dateSeed}`;
	// The tab being played lives beside the day's save, so a new day starts on the first one.
	const tabKey = `${storageKey}:tab`;
	// Previous versions encoded months from zero instead of one.
	const legacyStorageKey = String(dateSeed - 100);
	const totalStars = $derived($puzzleData.reduce((total, puzzle) => total + puzzle.stars, 0));
	const level = $derived(levelFor(totalStars));
	/** @param {string | null} raw */
	function mergeStoredGame(raw) {
		const current = get(puzzleData);
		// A damaged puzzle in the stored save keeps this tab's copy of it.
		const merged = mergeSavedGames(current, restoreSavedGame(current, [raw]));
		if (JSON.stringify(merged) !== JSON.stringify(current)) puzzleData.set(merged);
	}
	function saveProgress() {
		try {
			const stored = localStorage.getItem(storageKey);
			mergeStoredGame(stored);
			const data = JSON.stringify(get(puzzleData));
			if (data !== stored) localStorage.setItem(storageKey, data);
		} catch {
			/* Play without persistence. */
		}
	}
	onMount(() => {
		try {
			removeOldDays(localStorage);
		} catch {
			/* Storage is unavailable; there is nothing to clean up. */
		}
		try {
			puzzleData.set(
				restoreSavedGame(get(puzzleData), [
					localStorage.getItem(storageKey),
					localStorage.getItem(legacyStorageKey)
				])
			);
		} catch {
			/* Start today's puzzles if saved data is unavailable. */
		}
		try {
			currentPuzzleIndex.set(parseTabIndex(localStorage.getItem(tabKey)));
		} catch {
			/* Start on the first puzzle if saved data is unavailable. */
		}
		ready = true;

		// Let an active game continue past midnight. Only advance the day on return.
		function loadTodayOnReturn() {
			if (document.visibilityState === 'visible' && getDateSeed() !== dateSeed) location.reload();
		}
		// Another tab on the same day wrote its progress: pick it up instead of overwriting it.
		/** @param {StorageEvent} event */
		function loadFromOtherTab(event) {
			if (event.storageArea !== localStorage || event.key !== storageKey || !event.newValue) return;
			mergeStoredGame(event.newValue);
			saveProgress();
		}
		document.addEventListener('visibilitychange', loadTodayOnReturn);
		window.addEventListener('pageshow', loadTodayOnReturn);
		window.addEventListener('storage', loadFromOtherTab);
		return () => {
			window.removeEventListener('storage', loadFromOtherTab);
			document.removeEventListener('visibilitychange', loadTodayOnReturn);
			window.removeEventListener('pageshow', loadTodayOnReturn);
		};
	});
	$effect(() => {
		const tab = String($currentPuzzleIndex);
		if (ready) {
			try {
				localStorage.setItem(tabKey, tab);
			} catch {
				/* Play without persistence. */
			}
		}
	});
	$effect(() => {
		$puzzleData;
		if (ready) saveProgress();
	});
</script>

<div class="board">
	<div class="puzzle-tabs" aria-label="Daily puzzles">
		{#each $puzzleData as puzzle, index (index)}
			<PuzzleTab
				targetNumber={puzzle.target}
				stars={puzzle.stars}
				active={$currentPuzzleIndex === index}
				handler={() => currentPuzzleIndex.set(index)}
			/>
		{/each}
	</div>
	<div class="puzzle-container"><Puzzle /></div>
	<div class="progress-section">
		<div class="progress-label">
			<span>{level}</span>
			{#if onresults}
				<button class="results-button" onclick={onresults}
					>Results <ChevronRight size={16} /></button
				>
			{/if}
			<span class="star-count">{totalStars} / 15</span>
		</div>
		<progress value={totalStars} max="15" aria-label="Stars earned today"></progress>
	</div>
	<Operations />
</div>
