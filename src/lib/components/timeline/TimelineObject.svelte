<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { createTimelineArrowsStoreContext } from './timelineArrows.store.svelte.js';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
	import ObjectPreview from './ObjectPreview.svelte';
	import TimelineSpan from './TimelineSpan.svelte';
	import TimelineSpanArrows from './TimelineSpanArrows.svelte';

	const { item } = $props();
	const timelineStore = getTimelineStoreContext();
	const timelineArrowsStore = createTimelineArrowsStoreContext({
		data: () => item.linkedEvents,
		id: () => item.id
	});

	const width = $derived(timelineStore.range[1]);

	// $effect(() => {
	// 	timelineArrowsStore.data = item.linkedEvents;
	// });
</script>

<div class="d-flex border-bottom position-relative" style="width: fit-content;">
	<div
		class="flex-grow-0 flex-shrink-0 position-sticky start-0 bg-white z-1 border-end border-start"
		style="width:{OBJECT_PREVIEW_WIDTH}px;"
	>
		<ObjectPreview
			inventoryNumber={item.inventoryNumber}
			imgSrc={item.importMedia[0]}
			eventsNumber={item.linkedEvents.length}
		/>
	</div>
	<TimelineSpanArrows id={item.id} events={item.linkedEvents}>
		<div class="col-auto position-relative">
			{#each item.linkedEvents as event, i (event.id)}
				<TimelineSpan {event} />
			{/each}
		</div>
	</TimelineSpanArrows>
</div>
