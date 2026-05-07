<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import ObjectPreview from './ObjectPreview.svelte';

	const timelineStore = getTimelineStoreContext();
	const width = $derived(timelineStore.range[1]);
	const { item } = $props();
</script>

<div class="d-flex border-bottom" style="width: fit-content;">
	<div class="left position-sticky start-0 bg-white z-1 border-end border-start">
		<ObjectPreview
			inventoryNumber={item.inventoryNumber}
			imgSrc={item.importMedia[0]}
			eventsNumber={item.linkedEvents.length}
		/>
	</div>
	<div class="col-auto">
		{#each item.linkedEvents as event, i (event.id)}
			<div style="width:{width}px;" class="mx-4 position-relative">ciao {i}</div>
		{/each}
	</div>
</div>

<style>
	.left {
		flex: 0 0 auto;
		width: 200px;
	}
</style>
