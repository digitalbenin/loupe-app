<script>
	import { getTimelineStoreContext } from './timeline.store.svelte';
	const { events } = $props();
	const timelineStore = getTimelineStoreContext();
	const eventIndex = $derived(events.findIndex((e) => e.id === timelineStore.selected.id));
</script>

<div class="d-flex align-items-center justify-content-between gap-2 border-bottom mb-3 pb-2">
	<div class="d-flex align-items-center gap-2">
		<div
			class="rounded flex-shrink-0 flex-grow-0 overflow-hidden border"
			style="width: 50px; height: 50px"
		>
			<img
				src={timelineStore.selected.object.media[0]?.url}
				alt={timelineStore.selected.object.title}
				class="object-fit-cover"
				width="100%"
				height="100%"
				loading="lazy"
			/>
		</div>
		<div>{timelineStore.selected.object.title}</div>
	</div>
	<div class="d-flex align-items-center gap-2">
		<button
			class="btn btn-sm btn-outline-secondary"
			onclick={() => (timelineStore.selected = events[eventIndex - 1])}
			disabled={eventIndex === 0}
			aria-label="Previous event"><i class="bi bi-chevron-left"></i></button
		>
		<div>
			{eventIndex + 1} / {events.length}
		</div>

		<button
			class="btn btn-sm btn-outline-secondary"
			onclick={() => (timelineStore.selected = events[eventIndex + 1])}
			disabled={eventIndex === events.length - 1}
			aria-label="Next event"><i class="bi bi-chevron-right"></i></button
		>
	</div>
</div>
