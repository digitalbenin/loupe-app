<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	const timelineStore = getTimelineStoreContext();

	const { imgSrc, inventoryNumber, eventsNumber, object } = $props();
</script>

<div class="p-2">
	<div class="d-flex gap-2">
		<div
			class="rounded flex-shrink-0 flex-grow-0 overflow-hidden"
			style="width: 50px; height: 50px"
		>
			<img
				src={imgSrc}
				alt={inventoryNumber}
				class="object-fit-cover"
				width="100%"
				height="100%"
				loading="lazy"
			/>
		</div>
		<div class="overflow-hidden">
			<div class=" text-truncate">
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
