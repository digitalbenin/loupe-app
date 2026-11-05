<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';

	const timelineStore = getTimelineStoreContext();

	const { media = [], inventoryNumber, eventsNumber, object } = $props();
</script>

<div class="p-2">
	<div class="d-flex gap-2">
		<EntityListMediaPreview {media} size={70} />
		<div class="overflow-hidden">
			<div class="text-truncate fs-7">
				{object.ownerId}
			</div>
			<div class="text-truncate fw-bold my-1">
				{inventoryNumber}
			</div>
			<button
				class="btn btn-sm btn-outline-secondary"
				onclick={() => (timelineStore.selectedObject = object)}
			>
				{eventsNumber} event{eventsNumber === 1 ? '' : 's'}
			</button>
		</div>
	</div>
</div>
