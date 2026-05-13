<script>
	import { fade } from 'svelte/transition';
	import { getTimelineArrowsStoreContext } from './timelineArrows.store.svelte.js';
	import { OBJECT_PREVIEW_WIDTH, MARGIN, EVENT_SPAN_HEIGHT } from './timelineUtils.js';
	const { id, events, children } = $props();
	const timelineArrowsStore = getTimelineArrowsStoreContext(id);
</script>

<div
	class="position-sticky pe-none d-flex flex-column z-1"
	style="width:{MARGIN}px;left:{OBJECT_PREVIEW_WIDTH}px"
>
	{#each events as event (event.id)}
		<div
			class="d-flex align-items-center flex-grow-0 flex-shrink-0 ps-1 my-1"
			style="height: {EVENT_SPAN_HEIGHT}px;"
		>
			{#if !timelineArrowsStore.items.get(event.id).current && timelineArrowsStore.items.get(event.id).direction === 'left'}
				<i transition:fade class="bi bi-arrow-left-square-fill text-secondary bg-body-tertiary"></i>
			{/if}
		</div>
	{/each}
</div>

{@render children?.()}

<div class="position-sticky pe-none d-flex flex-column z-1" style="width:{MARGIN}px;right:0px">
	{#each events as event (event.id)}
		<div
			class="d-flex align-items-center flex-grow-0 flex-shrink-0 pe-1 my-1"
			style="height: {EVENT_SPAN_HEIGHT}px;"
		>
			{#if !timelineArrowsStore.items.get(event.id).current && timelineArrowsStore.items.get(event.id).direction === 'right'}
				<i transition:fade class="bi bi-arrow-right-square-fill text-secondary bg-body-tertiary"
				></i>
			{/if}
		</div>
	{/each}
</div>
