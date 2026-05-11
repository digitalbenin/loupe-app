<script>
	import { fade } from 'svelte/transition';
	import { getTimelineArrowsStoreContext } from './timelineArrows.store.svelte.js';
	const { id, events, children } = $props();
	const timelineArrowsStore = getTimelineArrowsStoreContext(id);
</script>

<div
	class="timelineSpanArrowsContainer position-sticky pe-none d-flex flex-column"
	style="left:200px"
>
	{#each events as event (event.id)}
		<div class="d-flex align-items-center h-100 ps-1">
			{#if !timelineArrowsStore.items.get(event.id).current}
				<i transition:fade class="bi bi-arrow-left-square-fill text-secondary"></i>
			{/if}
		</div>
	{/each}
</div>

{@render children?.()}

<div
	class="timelineSpanArrowsContainer position-sticky pe-none d-flex flex-column"
	style="right:0px"
>
	{#each events as event (event.id)}
		<div class="d-flex align-items-center h-100 pe-1">
			{#if !timelineArrowsStore.items.get(event.id).current}
				<i transition:fade class="bi bi-arrow-right-square-fill text-secondary"></i>
			{/if}
		</div>
	{/each}
</div>

<style>
	.timelineSpanArrowsContainer {
		width: 1.5rem;
	}
</style>
