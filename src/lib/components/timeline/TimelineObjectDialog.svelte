<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';

	import TimelineObjectDialogCard from './TimelineObjectDialogCard.svelte';

	const timelineStore = getTimelineStoreContext();
</script>

<BaseAlertDialog bind:open={timelineStore.selectedObject} contentProps={{ preventScroll: false }}>
	{#snippet title()}
		Events of object: {timelineStore.selectedObject.title}
	{/snippet}
	{#snippet description()}
		<div>
			{#each timelineStore.selectedObject.linkedEvents as event, i}
				{@const last = i === timelineStore.selectedObject.linkedEvents.length - 1}
				<TimelineObjectDialogCard {event} {last} />
			{/each}
		</div>
	{/snippet}
</BaseAlertDialog>
