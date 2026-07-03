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
</script>

<div class="position-relative">
	<div class="d-flex align-items-center justify-content-between mb-2">
		<div>{totalCount ?? timeLineStore.data.length} objects</div>
		<div class="d-flex align-items-center gap-4">
			<div class="d-flex align-items-center gap-2">
				<input type="checkbox" class="form-check-input" bind:checked={timeLineStore.simpleView} />
				<span class="small text-body-secondary"> Simple view</span>
			</div>
		</div>
	</div>

	<TimelineWrapper>
		<TimelineGrid />
		<TimelineTopbar />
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
