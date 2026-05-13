<script>
	import { fade } from 'svelte/transition';
	import { getTimelineArrowsStoreContext } from './timelineArrows.store.svelte.js';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
	const { id, events, children } = $props();
	const timelineArrowsStore = getTimelineArrowsStoreContext(id);
</script>

<div
	class="timelineSpanArrowsContainer position-sticky pe-none d-flex flex-column z-1"
	style="left:{OBJECT_PREVIEW_WIDTH}px"
>
	{#each events as event (event.id)}
		<div class="d-flex align-items-center h-100 ps-1">
			{#if !timelineArrowsStore.items.get(event.id).current && timelineArrowsStore.items.get(event.id).direction === 'left'}
				<i transition:fade class="bi bi-arrow-left-square-fill text-secondary bg-body-tertiary"></i>
			{/if}
		</div>
	{/each}
</div>

{@render children?.()}

<div
	class="timelineSpanArrowsContainer position-sticky pe-none d-flex flex-column z-1"
	style="right:0px"
>
	{#each events as event (event.id)}
		<div class="d-flex align-items-center h-100 pe-1">
			{#if !timelineArrowsStore.items.get(event.id).current && timelineArrowsStore.items.get(event.id).direction === 'right'}
				<i transition:fade class="bi bi-arrow-right-square-fill text-secondary bg-body-tertiary"
				></i>
			{/if}
		</div>
	{/each}
</div>

<style>
	.timelineSpanArrowsContainer {
		width: 1.5rem;
	}
</style>
