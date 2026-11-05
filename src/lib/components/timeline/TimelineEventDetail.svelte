<script>
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { fade } from 'svelte/transition';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { IconArrowUpRight, IconX } from '@tabler/icons-svelte';
	import { edtfToHumanReadable } from './timelineUtils.js';
	import { buildProvenanceSentenceParts } from '$lib/utils/event-sentences-new.js';
	import ProvenanceSentence from './Sentence.svelte';

	const timelineStore = getTimelineStoreContext();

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

{#if timelineStore.selected && !timelineStore.selectedModal}
	<div
		transition:fade
		class="eventDetail position-absolute p-2 bg-white border shadow-sm rounded z-3"
	>
		<div class="d-flex align-items-center justify-content-between pb-1">
			<div
				class="badge p-2 capitalize-first-only"
				style:background-color={getEventTypeColor(timelineStore.selected.eventType)}
			>
				{timelineStore.selected.eventType}
			</div>
			<button class="btn btn-sm" onclick={() => (timelineStore.selected = null)}>
				<IconX stroke={2} size={16} /></button
			>
		</div>
		{#if timelineStore.selected.eventDateEdtf}
			<div class="text-body-secondary py-1 border-top border-bottom my-2 fs-7">
				{edtfToHumanReadable(timelineStore.selected.eventDateEdtf)}
			</div>
		{/if}
		<div>
			{#if timelineStore.selected.title}
				<p class="lh-sm">
					{timelineStore.selected.title || sentence}
				</p>
			{:else}
				<p class="lh-sm">
					<ProvenanceSentence sentence={sentenceMeta}>
						{#snippet actor({ text, _type })}
							<span class="fw-semibold">
								{text}
							</span>
						{/snippet}
					</ProvenanceSentence>
				</p>
			{/if}
			<button class="btn btn-sm btn-light" onclick={() => (timelineStore.selectedModal = true)}>
				Show details <IconArrowUpRight stroke={2} size={16} />
			</button>
		</div>
	</div>
{/if}

<style>
	.eventDetail {
		width: 280px;
		top: 40px;
		right: 10px;
	}

	.point {
		width: 10px;
		height: 10px;
	}
</style>
