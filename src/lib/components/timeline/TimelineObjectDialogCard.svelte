<script>
	import { getEventTypeColor, getEventTypeIcon } from '$lib/config/event-types.js';
	import { edtfToHumanReadable } from './timelineUtils.js';
	import ProvenanceSentence from './Sentence.svelte';
	const { event, last } = $props();
	const sentenceMeta = $derived.by(() => {
		const actors =
			event.actorGroups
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
			category: event.eventType,
			actors: actors
		};
	});
</script>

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
	<div class="pb-3 w-100">
		<div class="text-body-secondary mb-1 w-100 fs-7">
			{edtfToHumanReadable(event.eventDateEdtf)}
		</div>
		{#if event.eventTitle}
			<p class="lh-sm">
				{event.eventTitle}
			</p>
		{:else}
			<p class="lh-sm mb-1">
				<ProvenanceSentence sentence={sentenceMeta}>
					{#snippet actor({ text, _type })}
						<span class="fw-semibold">
							{text}
						</span>
					{/snippet}
				</ProvenanceSentence>
			</p>
			{#if event.eventLocationEnd && event.eventLocationStart && event.eventLocationEnd !== event.eventLocationStart}
				<p class="lh-sm mb-1">
					The object moved from <span class="fw-semibold">{event.eventLocationStart}</span> to
					<span class="fw-semibold">{event.eventLocationEnd}</span>
				</p>
			{/if}
			{#if event.eventLocationEnd && event.eventLocationStart && event.eventLocationEnd === event.eventLocationStart}
				<p class="lh-sm mb-1">
					The object stayed in <span class="fw-semibold">{event.eventLocationStart}</span>
				</p>
			{/if}
			{#if event.eventLocationEnd && !event.eventLocationStart}
				<p class="lh-sm mb-1">
					The object moved to <span class="fw-semibold">{event.eventLocationEnd}</span>
				</p>
			{/if}
			{#if !event.eventLocationEnd && event.eventLocationStart}
				<p class="lh-sm mb-1">
					The object left <span class="fw-semibold">{event.eventLocationStart}</span>
				</p>
			{/if}
		{/if}
	</div>
</div>

<style>
	.icon {
		width: 40px;
		height: 40px;
	}
</style>
