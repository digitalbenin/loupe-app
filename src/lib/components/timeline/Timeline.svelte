<script>
	import { Tooltip } from 'bits-ui';
	import { createTimelineStoreContext } from './timeline.store.svelte.js';
	import TimelineObject from './TimelineObject.svelte';
	import TimelinexAxis from './TimelinexAxis.svelte';
	import TimelineWrapper from './TimelineWrapper.svelte';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
	import TimelineGrid from './TimelineGrid.svelte';

	const { objects } = $props();
	const timeLineStore = createTimelineStoreContext({ data: () => objects });
</script>

<h1>my timeline</h1>
<div>
	<div class="d-flex align-items-center justify-content-between mb-2">
		<div>{timeLineStore.data.length} objects</div>
		<div class="d-flex align-items-center gap-4">
			<div class="d-flex align-items-center gap-2">
				<input type="checkbox" class="form-check-input" bind:checked={timeLineStore.simpleView} />
				<span class="small text-body-secondary"> Simple view</span>
			</div>
		</div>
	</div>

	<TimelineWrapper>
		<TimelineGrid />
		<div class="d-flex position-sticky top-0 z-2" style="width: fit-content">
			<div
				class="d-flex justify-content-between flex-grow-0 flex-shrink-0 position-sticky start-0 bg-white p-2 border-end border-bottom"
				style="width:{OBJECT_PREVIEW_WIDTH}px;"
			>
				<div class="btn-group" role="group" aria-label="Zoom control">
					<button
						class="btn btn-sm btn-outline-secondary"
						onclick={timeLineStore.decreaseZoom}
						aria-label="zoom out"><i class="bi bi-zoom-out"></i></button
					>
					<button
						class="btn btn-sm btn-outline-secondary"
						onclick={timeLineStore.reset}
						aria-label="fit zoom"><i class="bi bi-arrows-expand-vertical"></i></button
					>
					<button
						class="btn btn-sm btn-outline-secondary"
						onclick={timeLineStore.increaseZoom}
						aria-label="zoom in"><i class="bi bi-zoom-in"></i></button
					>
				</div>
				<div class="btn-group" role="group" aria-label="Navigation control">
					<button
						class="btn btn-sm btn-outline-secondary"
						onclick={timeLineStore.scrollLeft}
						aria-label="scroll left"><i class="bi bi-arrow-left"></i></button
					>
					<button
						class="btn btn-sm btn-outline-secondary"
						onclick={timeLineStore.scrollRight}
						aria-label="scroll right"><i class="bi bi-arrow-right"></i></button
					>
				</div>
			</div>
			<div class="col-auto d-flex align-items-end border-bottom bg-body-tertiary">
				<TimelinexAxis />
			</div>
		</div>
		<Tooltip.Provider>
			{#each timeLineStore.data as item, i (item.id)}
				<TimelineObject {item} />
			{/each}
		</Tooltip.Provider>
	</TimelineWrapper>
</div>
