<script>
	import { Tooltip } from 'bits-ui';
	import { createTimelineStoreContext } from './timeline.store.svelte.js';
	import TimelineObject from './TimelineObject.svelte';
	import TimelinexAxis from './TimelinexAxis.svelte';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
	const { objects } = $props();
	const timeLineStore = createTimelineStoreContext({ data: () => objects });

	function trackScroll(element) {
		const handleScroll = () => {
			timeLineStore.rootScrollLeft = element.scrollLeft;
		};

		element.addEventListener('scroll', handleScroll);
		return () => element.removeEventListener('scroll', handleScroll);
	}

	$inspect('timeline store', timeLineStore.data);
</script>

<h1>my timeline</h1>
<div>
	<div class="d-flex align-items-center justify-content-between">
		<div>{timeLineStore.data.length} objects</div>
		<div class="d-flex align-items-center gap-4">
			<div class="d-flex align-items-center gap-2">
				<input
					type="number"
					class="form-control form-sm"
					min="1"
					max="100"
					step="1"
					bind:value={timeLineStore.pixelsPerYear}
				/>
				<span class="small text-body-secondary"> pixels/year</span>
			</div>
			<div class="d-flex align-items-center gap-2">
				<input type="checkbox" class="form-check-input" bind:checked={timeLineStore.simpleView} />
				<span class="small text-body-secondary"> Simple view</span>
			</div>
		</div>
	</div>

	<div
		class="overflow-x-auto overflow-y-hidden position-relative"
		bind:this={timeLineStore.root}
		{@attach trackScroll}
	>
		<div class="d-flex position-sticky top-0" style="width: fit-content">
			<div
				class="flex-grow-0 flex-shrink-0 position-sticky start-0 bg-white"
				style="width:{OBJECT_PREVIEW_WIDTH}px;"
			>
				zoom
			</div>
			<div class="col-auto"><TimelinexAxis /></div>
		</div>
		<Tooltip.Provider>
			{#each timeLineStore.data as item, i (item.id)}
				<TimelineObject {item} />
			{/each}
		</Tooltip.Provider>
	</div>
</div>
