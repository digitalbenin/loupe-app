<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BasePills, { Trigger, Content } from '$lib/components/base/BasePills.svelte';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import TimelineDialogEventsCarousel from './TimelineDialogEventsCarousel.svelte';
	const timelineStore = getTimelineStoreContext();
	let selectedTab = $state('info');

	const eventDatePhrase = $derived.by(() =>
		getEventDatePhrase(timelineStore.selected.eventDateEdtf)
	);

	const events = $derived.by(() => {
		return timelineStore.getObjectEvents(timelineStore.selected.objectId);
	});
</script>

<BaseAlertDialog
	bind:open={timelineStore.selectedModal}
	contentProps={{ preventScroll: false }}
>
	{#snippet title()}
		<div class="d-flex align-items-center gap-2">
			<div
				class="point rounded-circle"
				style:background-color={getEventTypeColor(timelineStore.selected.eventType)}
			></div>
			<div class="text-capitalize">{timelineStore.selected.eventType}</div>
		</div>
	{/snippet}
	{#snippet description()}
		<TimelineDialogEventsCarousel {events} />
		<BasePills bind:value={selectedTab}>
			{#snippet triggers()}
				<Trigger value="info" class="nav-link {selectedTab === 'info' ? 'active' : ''}"
					>Event info</Trigger
				>
				<Trigger value="references" class="nav-link {selectedTab === 'references' ? 'active' : ''}"
					>References</Trigger
				>
			{/snippet}
			{#snippet children()}
				<Content value="info" class="mt-3">
					{#if timelineStore.selected.eventTitle}
						<div class="border-bottom mb-2">
							<h6>Title</h6>
							<p>{timelineStore.selected.eventTitle}</p>
						</div>
					{/if}
					<div class="border-bottom mb-2">
						<h6>Category</h6>
						<p>{timelineStore.selected.eventType}</p>
					</div>
					<div class="border-bottom mb-2">
						<h6>Date</h6>
						<p>{eventDatePhrase}</p>
					</div>
					{#if timelineStore.selected.eventDescription}
						<div class="border-bottom mb-2">
							<h6>Description</h6>
							<p>{timelineStore.selected.eventDescription}</p>
						</div>
					{/if}
					{#if timelineStore.selected.eventLocationStart || timelineStore.selected.eventLocationEnd}
						<div class="border-bottom mb-2">
							<h6>Location</h6>
							<p>
								{timelineStore.selected.eventLocationStart}
								{timelineStore.selected.eventLocationStart &&
								timelineStore.selected.eventLocationEnd
									? ' → '
									: ''}
								{timelineStore.selected.eventLocationEnd}
							</p>
						</div>
					{/if}
					{#if timelineStore.selected.actorGroups[0].actors.length > 0}
						<div class="border-bottom mb-2">
							<h6>Actors Source</h6>
							<ul>
								{#each timelineStore.selected.actorGroups[0].actors as actor}
									<li>{actor.name}</li>
								{/each}
							</ul>
						</div>
					{/if}
					{#if timelineStore.selected.actorGroups[1].actors.length > 0}
						<div class="border-bottom mb-2">
							<h6>Actors Target</h6>
							<ul>
								{#each timelineStore.selected.actorGroups[1].actors as actor}
									<li>{actor.name}</li>
								{/each}
							</ul>
						</div>
					{/if}
					{#if timelineStore.selected.actorGroups[2].actors.length > 0}
						<div class="border-bottom mb-2">
							<h6>Actors Intermediary</h6>
							<ul>
								{#each timelineStore.selected.actorGroups[2].actors as actor}
									<li>{actor.name}</li>
								{/each}
							</ul>
						</div>
					{/if}
				</Content>
				<Content value="references" class="mt-3">
					{#if timelineStore.selected.references && timelineStore.selected.references.length > 0}
						<ul>
							{#each timelineStore.selected.references as reference}
								<li>
									{#if reference.url}
										<a href={reference.url} target="_blank" rel="noopener noreferrer">
											{reference.title || reference.url}
										</a>
									{:else}
										{reference.title}
									{/if}
								</li>
							{/each}
						</ul>
					{:else}
						<p>No references available.</p>
					{/if}
				</Content>
			{/snippet}
		</BasePills>
	{/snippet}
</BaseAlertDialog>

<style>
	.point {
		width: 10px;
		height: 10px;
	}
</style>
