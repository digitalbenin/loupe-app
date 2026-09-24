<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { getEventTypeColor, getEventTypeIcon } from '$lib/config/event-types.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import { getGeneratedObjectEventSentence } from '$lib/utils/event-sentences.js';

	const timelineStore = getTimelineStoreContext();
</script>

{#snippet card(event, last)}
	<div class="d-flex gap-2 mb-1">
		<div class="d-flex flex-column align-items-center gap-1">
			<div
				class="icon rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0 flex-grow-0"
				style:background-color={getEventTypeColor(event.eventType)}
			>
				<i class={`bi bi-${getEventTypeIcon(event.eventType)}`}></i>
			</div>
			{#if !last}
				<div class="border-start h-100 border-2"></div>
			{/if}
		</div>
		<div class="pb-3">
			{getGeneratedObjectEventSentence({
				type: event.eventType,
				dateEdtf: event.eventDateEdtf,
				locationStart: event.locationStart,
				locationEnd: event.locationEnd,
				actorGroups: event.actorGroups
			})}
		</div>
	</div>
{/snippet}

<BaseAlertDialog
	bind:open={timelineStore.selectedObject}
	contentProps={{ preventScroll: false }}
>
	{#snippet title()}
		Events of object: {timelineStore.selectedObject.title}
	{/snippet}
	{#snippet description()}
		<div>
			{#each timelineStore.selectedObject.linkedEvents as event, i}
				{@const last = i === timelineStore.selectedObject.linkedEvents.length - 1}
				{@render card(event, last)}
			{/each}
		</div>
	{/snippet}
</BaseAlertDialog>

<style>
	.icon {
		width: 40px;
		height: 40px;
	}
</style>
