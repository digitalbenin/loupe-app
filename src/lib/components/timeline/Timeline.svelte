<script>
	import { createTimelineStoreContext } from './timeline.store.svelte.js';
	import TimelineObject from './TimelineObject.svelte';
	import TimelinexAxis from './TimelinexAxis.svelte';
	const { objects } = $props();
	const timeLineStore = createTimelineStoreContext({});

	$effect(() => {
		timeLineStore.data = objects;
	});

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
	<div class="overflow-x-auto">
		<div class="d-flex position-sticky top-0" style="width: fit-content">
			<div class="left position-sticky start-0 bg-white">zoom</div>
			<div class="col-auto"><TimelinexAxis /></div>
		</div>
		{#each timeLineStore.data as item, i (item.id)}
			<TimelineObject {item} />
		{/each}
	</div>
</div>

<!-- <div class="fw-semibold mt-3 mb-0 d-flex align-items-center justify-content-between">
				<div>{totalObjectCount} objects</div>
				<div class="d-flex align-items-center gap-4">
					<div class="d-flex align-items-center gap-2">
						<input
							type="number"
							class="form-control form-sm"
							min="1"
							max="100"
							step="1"
							bind:value={pixelsPerYear}
						/>
						<span class="small text-body-secondary"> pixels/year</span>
					</div>
					<div class="d-flex align-items-center gap-2">
						<input type="checkbox" class="form-check-input" bind:checked={simple} />
						<span class="small text-body-secondary"> Simple view</span>
					</div>
				</div>
			</div>
			<section class="bg-white border rounded p-3 d-flex flex-column overflow-hidden gap-3">
				<div
					class="d-flex flex-column overflow-x-auto position-relative"
					bind:clientHeight={heigth}
					bind:this={root}
				>
					<TimelinexAxis {xScale} width={maxRange} ticksHeigth={heigth} />
					{#each loadedObjectRows as objectRow, index (objectRow.id)}
						<ProjectObjectEventsRowHeader projectId={data.projectId} {objectRow}
						></ProjectObjectEventsRowHeader>
						<ProjectObjectEventsRow
							projectId={data.projectId}
							{objectRow}
							{xScale}
							{simple}
							{root}
							isLast={index === loadedObjectRows.length - 1}
						/>
					{/each}
				</div>

			</section> -->

<style>
	.left {
		flex: 0 0 auto;
		width: 200px;
	}
</style>
