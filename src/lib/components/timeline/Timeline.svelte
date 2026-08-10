<script>
	import { Tooltip } from 'bits-ui';
	import { createTimelineStoreContext } from './timeline.store.svelte.js';
	import TimelineObject from './TimelineObject.svelte';
	import TimelinexAxis from './TimelinexAxis.svelte';
	import TimelineWrapper from './TimelineWrapper.svelte';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
	import TimelineGrid from './TimelineGrid.svelte';
	import TimelineTopbar from './TimelineTopbar.svelte';
	import TimelineEventDetail from './TimelineEventDetail.svelte';
	import TimelineDialog from './TimelineDialog.svelte';
	import TimelineObjectDialog from './TimelineObjectDialog.svelte';

	const { objects, totalCount } = $props();
	const timeLineStore = createTimelineStoreContext({ data: () => objects });

	function handlePageControl(event) {
		const type = event.detail ?? '';
		if (type === 'zoom-out') timeLineStore.decreaseZoom();
		else if (type === 'zoom-in') timeLineStore.increaseZoom();
		else if (type === 'reset') timeLineStore.reset();
		else if (type === 'scroll-left') timeLineStore.scrollLeft();
		else if (type === 'scroll-right') timeLineStore.scrollRight();
	}
</script>

<svelte:window
	on:timeline-zoom-out={handlePageControl}
	on:timeline-zoom-in={handlePageControl}
	on:timeline-reset={handlePageControl}
	on:timeline-scroll-left={handlePageControl}
	on:timeline-scroll-right={handlePageControl}
/>

<div class="position-relative">
	<div class="d-flex align-items-center justify-content-between mb-2 mt-2">
		<div class="small text-body-secondary fw-bold">
			{totalCount ?? timeLineStore.data.length} objects
		</div>
	</div>

	<TimelineWrapper>
		<TimelineGrid />
		<TimelineTopbar showControls={false} />
		<Tooltip.Provider>
			{#each timeLineStore.data as item, i (item.id)}
				<TimelineObject {item} />
			{/each}
		</Tooltip.Provider>
	</TimelineWrapper>
	<TimelineEventDetail />
</div>
<TimelineDialog />
<TimelineObjectDialog />
