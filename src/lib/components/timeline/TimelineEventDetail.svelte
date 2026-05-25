<script>
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getGeneratedObjectEventSentence } from '$lib/utils/event-sentences.js';
	import { fly } from 'svelte/transition';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	const timelineStore = getTimelineStoreContext();
	const sentence = $derived.by(() => {
		if (!timelineStore.selected) return '';

		const type = timelineStore.selected.eventType;
		const dateEdtf = timelineStore.selected.eventDateEdtf;
		const locationStart = timelineStore.selected.eventLocationStart;
		const locationEnd = timelineStore.selected.eventLocationEnd;
		const actorGroups = timelineStore.selected.actorGroups;
		return getGeneratedObjectEventSentence({
			type,
			dateEdtf,
			locationStart,
			locationEnd,
			actorGroups
		});
	});
</script>

{#if timelineStore.selected && !timelineStore.selectedModal}
	<div
		transition:fly={{ x: 250 }}
		class="eventDetail position-absolute p-2 bg-white border shadow-sm rounded z-3"
	>
		<div class="d-flex align-items-center justify-content-between pb-1 mb-1 border-bottom">
			<div>
				{timelineStore.selected.object.title}
			</div>
			<button class="btn-close" aria-label="Close" onclick={() => (timelineStore.selected = null)}
			></button>
		</div>
		<div class="d-flex align-items-center gap-1 mb-2">
			<div
				class="point rounded-circle"
				style:background-color={getEventTypeColor(timelineStore.selected.eventType)}
			></div>
			<h5 class="text-capitalize m-0">{timelineStore.selected.eventType}</h5>
		</div>
		<div>
			<p class=" lh-sm">
				{timelineStore.selected.title || sentence}
			</p>
			<button class="btn btn-sm btn-secondary" onclick={() => (timelineStore.selectedModal = true)}>
				Show details
			</button>
		</div>
	</div>
{/if}

<style>
	.eventDetail {
		width: 250px;
		top: 85px;
		right: 30px;
	}

	.point {
		width: 10px;
		height: 10px;
	}
</style>
