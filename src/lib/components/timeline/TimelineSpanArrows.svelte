<script>
	import { fade } from 'svelte/transition';
	import { getTimelineArrowsStoreContext } from './timelineArrows.store.svelte.js';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { OBJECT_PREVIEW_WIDTH, MARGIN, EVENT_SPAN_HEIGHT } from './timelineUtils.js';
	const { id, events, children } = $props();
	const timelineArrowsStore = getTimelineArrowsStoreContext(id);
	const timelineStore = getTimelineStoreContext();
</script>

<div class="position-sticky z-1" style="width:{MARGIN}px;left:{OBJECT_PREVIEW_WIDTH}px">
	{#each events as event (event.id)}
		<div
			class="d-flex align-items-center flex-grow-0 flex-shrink-0 ps-1 my-1"
			style="height: {EVENT_SPAN_HEIGHT}px;"
		>
			{#if !timelineArrowsStore.items.get(event.id).current && timelineArrowsStore.items.get(event.id).direction === 'left'}
				<button
					transition:fade
					class="btn btn-sm btn-secondary w-100 h-100 p-0 m-0 d-flex align-items-center justify-content-center"
					aria-label="scroll to event"
					onclick={() =>
						timelineStore.scrolltoElement(timelineArrowsStore.items.get(event.id).element)}
				>
					<i class="bi bi-arrow-left-short"></i>
				</button>
			{/if}
		</div>
	{/each}
</div>

{@render children?.()}

<div class="position-sticky z-1" style="width:{MARGIN}px;right:0px">
	{#each events as event (event.id)}
		<div
			class="d-flex align-items-center flex-grow-0 flex-shrink-0 pe-1 my-1"
			style="height: {EVENT_SPAN_HEIGHT}px;"
		>
			{#if !timelineArrowsStore.items.get(event.id).current && timelineArrowsStore.items.get(event.id).direction === 'right'}
				<button
					transition:fade
					class="btn btn-sm btn-secondary w-100 h-100 p-0 m-0 d-flex align-items-center justify-content-center"
					aria-label="scroll to event"
					onclick={() =>
						timelineStore.scrolltoElement(timelineArrowsStore.items.get(event.id).element)}
				>
					<i class="bi bi-arrow-right-short"></i>
				</button>
			{/if}
		</div>
	{/each}
</div>
