<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import EntityListMediaPreview from '$lib/components/entity-pages/EntityListMediaPreview.svelte';

	const timelineStore = getTimelineStoreContext();

	const { media = [], inventoryNumber, eventsNumber, object } = $props();
</script>

<div class="p-2">
	<div class="d-flex gap-2">
		<EntityListMediaPreview {media} size={50} />
		<div class="overflow-hidden">
			<div class="text-truncate">
				{inventoryNumber}
			</div>
			<button
				class="btn btn-sm btn-secondary"
				onclick={() => (timelineStore.selectedObject = object)}
			>
				{eventsNumber} event{eventsNumber === 1 ? '' : 's'}
			</button>
		</div>
	</div>
</div>
