<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	const { event, intervalWidth, parsedDate } = $props();

	const startUncertain = $derived(
		parsedDate.values[0]?.uncertain.value ||
			parsedDate.values[0]?.approximate.value ||
			parsedDate.values[0]?.unspecified.value
	);
	const endUncertain = $derived(
		parsedDate.values[1]?.uncertain.value ||
			parsedDate.values[1]?.approximate.value ||
			parsedDate.values[1]?.unspecified.value
	);
	const opaque = $derived(startUncertain && endUncertain);
</script>

<div class="wrapper h-100 overflow-visible" style="width: {intervalWidth.width}px;">
	{#if intervalWidth.width >= 3}
		<div
			class=" interval h-100 border-start border-end border-light"
			style="
				--color-type:{getEventTypeColor(event.eventType)};
				--color-type-opacity: {opaque ? 0.5 : 1};
                width: {intervalWidth.width}px;
            "
			class:open-start={intervalWidth.type === 'open' && intervalWidth.position === 'start'}
			class:open-end={intervalWidth.type === 'open' && intervalWidth.position === 'end'}
			class:unknown-start={intervalWidth.type === 'unknown' && intervalWidth.position === 'start'}
			class:unknown-end={intervalWidth.type === 'unknown' && intervalWidth.position === 'end'}
			class:defined={intervalWidth.type === 'defined'}
		></div>
	{/if}
</div>

<style>
	.wrapper {
		flex: 0 0 auto;
	}

	.interval {
		box-sizing: border-box;
		/* overflow: visible;
		flex: 0 0 auto; */
	}

	.open-start {
		background-color: var(--color-type);
		clip-path: polygon(20% 0%, 100% 0%, 100% 100%, 20% 100%, 0% 50%);
	}

	.open-end {
		background-color: var(--color-type);
		clip-path: polygon(0% 0%, 80% 0%, 100% 50%, 80% 100%, 0% 100%);
	}

	.unknown-start {
		background: linear-gradient(
			-90deg,
			rgb(from var(--color-type) r g b / 1),
			rgb(from var(--color-type) r g b / 0)
		);
	}

	.unknown-end {
		background: linear-gradient(
			90deg,
			rgb(from var(--color-type) r g b / 1),
			rgb(from var(--color-type) r g b / 0)
		);
	}

	.defined {
		background-color: rgb(from var(--color-type) r g b / var(--color-type-opacity));
	}
</style>
