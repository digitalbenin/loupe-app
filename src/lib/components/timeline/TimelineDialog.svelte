<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BasePills, { Trigger, Content } from '$lib/components/base/BasePills.svelte';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import TimelineDialogEventsCarousel from './TimelineDialogEventsCarousel.svelte';
	import {
		IconArrowLeft,
		IconArrowRight,
		IconArrowBarToRight,
		IconArrowBarRight,
		IconArrowsLeftRight,
		IconExternalLink
	} from '@tabler/icons-svelte';
	import { edtfToHumanReadable } from './timelineUtils.js';
	import { buildProvenanceSentenceParts } from '$lib/utils/event-sentences-new.js';
	import ProvenanceSentence from './Sentence.svelte';
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { isImageMediaEntry } from '$lib/services/assets.js';

	const timelineStore = getTimelineStoreContext();
	let selectedTab = $state('info');
	const objectImage = $derived(timelineStore.selected?.object?.media?.find(isImageMediaEntry));

	const eventDatePhrase = $derived.by(() =>
		getEventDatePhrase(timelineStore.selected.eventDateEdtf)
	);

	const events = $derived.by(() => {
		return timelineStore.getObjectEvents(timelineStore.selected.objectId);
	});

	const eventIndex = $derived(events.findIndex((e) => e.id === timelineStore.selected.id));

	const sentenceMeta = $derived.by(() => {
		const actors =
			timelineStore.selected?.actorGroups
				.map((group) => {
					return group?.actors?.map((actor) => ({
						name: actor.name,
						type: group.key === 'intermediate' ? 'intermediary' : group.key
						// slug: actor.slug,
						// _type: actor._type
					}));
				})
				.flat() || [];

		return {
			category: timelineStore.selected?.eventType,
			actors: actors
		};
	});
</script>

<BaseAlertDialog bind:open={timelineStore.selectedModal} contentProps={{ preventScroll: false }}>
	{#snippet description()}
		<div class="d-flex gap-3 bg-body-tertiary p-2 rounded mb-3">
			<div class="col-5 d-flex flex-column gap-1">
				{#if objectImage}
					{#key timelineStore.selected.objectId}
						<EntityListMediaPreview media={[objectImage]} size={160} />
					{/key}
				{/if}
				<div class="fs-7">{timelineStore.selected?.object?.ownerName || 'No owner'}</div>
				<div class="fw-bold">{timelineStore.selected?.object?.title}</div>
			</div>
			<div>
				<div class="border-bottom pb-2 mb-2 lh-sm">
					{edtfToHumanReadable(timelineStore.selected.eventDateEdtf)}
				</div>
				{#if timelineStore.selected.eventTitle}
					<p class="lh-sm">
						{timelineStore.selected.eventTitle}
					</p>
				{:else}
					<p class="lh-sm fs-5">
						<ProvenanceSentence sentence={sentenceMeta}>
							{#snippet actor({ text, _type })}
								<span class="fw-semibold">
									{text}
								</span>
							{/snippet}
						</ProvenanceSentence>
					</p>
				{/if}
			</div>
		</div>
		<BasePills bind:value={selectedTab} type="underline">
			{#snippet triggers()}
				<Trigger value="info" class="nav-link fs-6 {selectedTab === 'info' ? 'active' : ''}"
					>Event info</Trigger
				>
				<Trigger
					value="references"
					class="nav-link fs-6 {selectedTab === 'references' ? 'active' : ''}">References</Trigger
				>
			{/snippet}
			<Content value="info" class="mt-3">
				<div
					class="badge p-2 mb-3"
					style:background-color={getEventTypeColor(timelineStore.selected.eventType)}
				>
					{timelineStore.selected.eventType}
				</div>
				{#if timelineStore.selected.eventDescription}
					<div class="border-bottom mb-2">
						<div class="fw-bold">Description</div>
						<p>{timelineStore.selected.eventDescription}</p>
					</div>
				{/if}
				{#if timelineStore.selected.eventLocationStart || timelineStore.selected.eventLocationEnd}
					<div class="mb-3 d-flex gap-3">
						{#if timelineStore.selected.eventLocationStart}
							<div>
								<div class="fw-bold mb-1">Location Start</div>
								<div class="lh-sm">{timelineStore.selected.eventLocationStart}</div>
							</div>
						{/if}
						{#if timelineStore.selected.eventLocationEnd}
							<div>
								<div class="fw-bold mb-1">Location End</div>
								<div class="lh-sm">{timelineStore.selected.eventLocationEnd}</div>
							</div>
						{/if}
					</div>
				{/if}
				{#if timelineStore.selected.actorGroups}
					<div class="fw-bold mb-2">Actors</div>
					{#if timelineStore.selected.actorGroups[0].actors.length > 0}
						{#each timelineStore.selected.actorGroups[0].actors as actor (actor.id)}
							<div class="mb-1">
								<span class="badge text-body bg-body-secondary fw-normal capitalize-first-only"
									>Source
									<IconArrowBarRight stroke={2} size={16} /></span
								>
								<a href={resolve(`/projects/${page.params.projectId}/actors/${actor.id}`)}
									>{actor.name}</a
								>
							</div>
						{/each}
					{/if}
					{#if timelineStore.selected.actorGroups[1].actors.length > 0}
						{#each timelineStore.selected.actorGroups[1].actors as actor (actor.id)}
							<div class="mb-1">
								<span class="badge text-body bg-body-secondary fw-normal capitalize-first-only"
									>Target
									<IconArrowBarToRight stroke={2} size={16} /></span
								>
								<a href={resolve(`/projects/${page.params.projectId}/actors/${actor.id}`)}
									>{actor.name}</a
								>
							</div>
						{/each}
					{/if}
					{#if timelineStore.selected.actorGroups[2].actors.length > 0}
						{#each timelineStore.selected.actorGroups[2].actors as actor (actor.id)}
							<div class="mb-1">
								<span class="badge text-body bg-body-secondary fw-normal capitalize-first-only"
									>Intermediary
									<IconArrowsLeftRight stroke={2} size={16} /></span
								>
								<a href={resolve(`/projects/${page.params.projectId}/actors/${actor.id}`)}
									>{actor.name}</a
								>
							</div>
						{/each}
					{/if}
				{/if}
			</Content>
			<Content value="references" class="mt-3">
				{#if timelineStore.selected.references && timelineStore.selected.references.length > 0}
					{#each timelineStore.selected.references as reference (reference.id)}
						<div
							class="border-bottom py-2 mb-2 d-flex align-items-center gap-3 justify-content-between"
						>
							<div class="d-flex align-items-center gap-1 min-w-0">
								<a href={resolve(`/projects/${page.params.projectId}/references/${reference.id}`)}
									>{reference.title}</a
								>
								{#if reference.link}
									<a
										href={reference.link}
										target="_blank"
										rel="noopener noreferrer"
										class="d-inline-flex align-items-center flex-shrink-0 text-reset"
										aria-label="Open external link for {reference.title}"
										title="Open external link"
									>
										<IconExternalLink size={16} />
									</a>
								{/if}
							</div>
							{#if reference.media && reference.media.length > 0}
								<div class="flex-shrink-0">
									<EntityListMediaPreview media={reference.media ?? []} size={50} />
								</div>
							{/if}
						</div>
					{/each}
				{:else}
					<p>No references available.</p>
				{/if}
			</Content>
		</BasePills>
	{/snippet}
	{#snippet footer()}
		<div class="d-flex justify-content-between align-items-center w-100">
			<button
				class="btn btn-outline-secondary"
				onclick={() => (timelineStore.selectedModal = false)}>Close</button
			>

			{#if events?.length > 1}
				<div class="flex-shrink-0 d-flex gap-2">
					<button
						onclick={() => (timelineStore.selected = events[eventIndex - 1])}
						disabled={eventIndex === 0}
						class="btn btn-primary d-flex align-items-center justify-content-center gap-1"
						><IconArrowLeft stroke={2} size={16} /> Previous event</button
					>
					<button
						onclick={() => (timelineStore.selected = events[eventIndex + 1])}
						disabled={eventIndex === events.length - 1}
						class="btn btn-primary d-flex align-items-center justify-content-center gap-1"
						>Next event <IconArrowRight stroke={2} size={16} /></button
					>
				</div>
			{/if}
		</div>
	{/snippet}
</BaseAlertDialog>
