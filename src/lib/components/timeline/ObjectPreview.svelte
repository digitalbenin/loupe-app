<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { IconExternalLink } from '@tabler/icons-svelte';

	const timelineStore = getTimelineStoreContext();

	const { media = [], inventoryNumber, eventsNumber, object } = $props();
</script>

<div class="p-2">
	<div class="d-flex gap-2">
		<EntityListMediaPreview {media} size={70} />
		<div class="overflow-hidden">
			<div class="text-truncate fs-7">
				{object.ownerName || 'No owner'}
			</div>
			<div class="d-flex align-items-center gap-1 fw-bold my-1">
				<span class="text-truncate">{inventoryNumber}</span>
				<a
					href={resolve(`/projects/${page.params.projectId}/objects/${object.id}`)}
					aria-label="Open object {inventoryNumber}"
					title="Open object"
					class="d-inline-flex align-items-center flex-shrink-0 text-reset"
				>
					<IconExternalLink size={16} />
				</a>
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
