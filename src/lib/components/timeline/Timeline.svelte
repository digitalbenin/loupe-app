<script>
	import { ScrollState, watch } from 'runed';
	import { Tooltip } from 'bits-ui';
	import { createTimelineStoreContext } from './timeline.store.svelte.js';
	import TimelineObject from './TimelineObject.svelte';
	import TimelinexAxis from './TimelinexAxis.svelte';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
	import { time } from 'drizzle-orm/pg-core';
	const { objects } = $props();
	const timeLineStore = createTimelineStoreContext({ data: () => objects });

	const scroll = new ScrollState({
		element: () => timeLineStore.root,
		onScroll: (e) => {
			timeLineStore.rootScrollLeft = scroll.x;
		}
	});

	watch(
		() => timeLineStore.zoom,
		async (curr, prev) => {
			const centerContentX = timeLineStore.rootScrollLeft + timeLineStore.vizViewportWidth / 2;
			const newScrollLeft = centerContentX * (curr / prev) - timeLineStore.vizViewportWidth / 2;
			scroll.scrollTo(newScrollLeft, 0);
		}
	);

	$inspect(timeLineStore.scale.domain(), timeLineStore.scale.range());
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

	<div
		class="overflow-x-auto overflow-y-hidden position-relative border rounded"
		bind:this={timeLineStore.root}
	>
		<div class="d-flex position-sticky top-0" style="width: fit-content">
			<div
				class="flex-grow-0 flex-shrink-0 position-sticky start-0 bg-white p-2 border-end border-bottom"
				style="width:{OBJECT_PREVIEW_WIDTH}px;"
			>
				<div class="btn-group" role="group" aria-label="Basic example">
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
			</div>
			<div class="col-auto d-flex align-items-end border-bottom"><TimelinexAxis /></div>
		</div>
		<Tooltip.Provider>
			{#each timeLineStore.data as item, i (item.id)}
				<TimelineObject {item} />
			{/each}
		</Tooltip.Provider>
	</div>
</div>
