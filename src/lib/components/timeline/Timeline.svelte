<script>
	import { watch } from 'runed';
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
	import { Virtualizer } from 'virtua/svelte';

	const { objects, totalCount, hasMoreObjects, loadNextObjectPage, loadingMoreObjects } = $props();
	const timeLineStore = createTimelineStoreContext({ data: () => objects });

	let virtualizerRef = $state();

	let _page = $state(1);
	let loadingNext = $state(false);

	function handleScroll(offset) {
		const threshold = 300;
		const scollHeight = virtualizerRef.getScrollSize();
		const viewportHeight = virtualizerRef.getViewportSize();
		const maxOffset = scollHeight - viewportHeight;
		const nearBottom = offset >= maxOffset - threshold;
		if (nearBottom && !loadingMoreObjects && hasMoreObjects) {
			void loadNextObjectPage();
		}
		timeLineStore.rootScrollHeight = scollHeight;
	}

	function handlePageControl(event) {
		const type = event.detail ?? '';
		if (type === 'zoom-out') timeLineStore.decreaseZoom();
		else if (type === 'zoom-in') timeLineStore.increaseZoom();
		else if (type === 'reset') timeLineStore.reset();
		else if (type === 'scroll-left') timeLineStore.scrollLeft();
		else if (type === 'scroll-right') timeLineStore.scrollRight();
	}

	$effect(() => {
		if (!virtualizerRef) return;
		timeLineStore.rootScrollHeight = virtualizerRef?.getScrollSize() || 0;
	});
</script>

<svelte:window
	on:timeline-zoom-out={handlePageControl}
	on:timeline-zoom-in={handlePageControl}
	on:timeline-reset={handlePageControl}
	on:timeline-scroll-left={handlePageControl}
	on:timeline-scroll-right={handlePageControl}
/>

<div class="position-relative">
	<TimelineWrapper>
		<TimelineTopbar showControls={false} />
		<TimelineGrid />

		<Tooltip.Provider>
			<Virtualizer
				data={timeLineStore.data}
				getKey={(item) => item.id}
				startMargin={48}
				bufferSize={300}
				onscroll={handleScroll}
				bind:this={virtualizerRef}
			>
				{#snippet children(item)}
					<TimelineObject {item} />
				{/snippet}
			</Virtualizer>
		</Tooltip.Provider>
	</TimelineWrapper>
	<TimelineEventDetail />
</div>
<TimelineDialog />
<TimelineObjectDialog />
