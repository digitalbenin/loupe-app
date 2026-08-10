<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityMentionLink from '$lib/components/shared/EntityMentionLink.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import { getEventDateLabel } from '$lib/utils/event-sentences.js';

	let { link, projectId, onEdit = () => {}, onRemove = () => {} } = $props();

	const dateLabel = $derived(getEventDateLabel(link.eventDateEdtf));

	const actorGroups = $derived(
		OBJECT_EVENT_ACTOR_ROLES.map((role) => ({
			key: role.key,
			label: role.label,
			actors: Array.isArray(link?.[role.actorsField]) ? link[role.actorsField] : []
		})).filter((actorGroup) => actorGroup.actors.length > 0)
	);
</script>

<div class="p-2" style="background-color: #d5d6d0;">
	<div class="d-flex flex-column gap-1 p-3 bg-white rounded-3">
		<div class="d-flex align-items-start justify-content-between gap-2 pb-3">
			<h4 class="mb-0 flex-grow-1 min-w-0 text-break">{link.eventTitle || 'Untitled event'}</h4>
			<div class="d-inline-flex gap-1 flex-shrink-0">
				<BaseButton
					class="btn btn-sm btn-outline-secondary"
					text="Edit"
					onClick={() => onEdit(link)}
				/>
				<BaseButton
					class="btn btn-sm btn-outline-danger"
					text="Remove"
					onClick={() => onRemove(link)}
				/>
			</div>
		</div>

		<div class="bg-body-tertiary rounded-2 p-2 d-flex flex-column">
			<div class="d-flex flex-column pb-2 border-bottom border-secondary-subtle">
				<span class="small text-body-tertiary">Date</span>
				<span class="small text-body">{dateLabel}</span>
				<span class="fs-7 text-body-tertiary">EDTF: {link.eventDateEdtf || '—'}</span>
			</div>

			<div class="d-flex gap-3 py-2 border-bottom border-secondary-subtle">
				<div class="d-flex flex-column flex-grow-1 min-w-0">
					<span class="small text-body-tertiary">Location (start)</span>
					<span class="small text-body text-break">{link.eventLocationStart || '—'}</span>
				</div>
				<div class="d-flex flex-column flex-grow-1 min-w-0">
					<span class="small text-body-tertiary">Location (end)</span>
					<span class="small text-body text-break">{link.eventLocationEnd || '—'}</span>
				</div>
			</div>

			<div class="d-flex flex-column pt-2">
				<span class="small text-body-tertiary">Description</span>
				<span class="small text-body text-break">{link.eventDescription || '—'}</span>
			</div>
		</div>

		<div class="d-flex flex-column py-2 border-bottom border-secondary-subtle">
			<span class="small text-body-tertiary">Actors</span>
			{#if actorGroups.length}
				<div class="d-flex flex-column align-items-start gap-1">
					{#each actorGroups as group (group.key)}
						{#each group.actors as actor (`${link.id}-${group.key}-${actor.id}`)}
							<div class="d-flex align-items-center gap-1">
								<EntityMentionLink
									{projectId}
									entity="actors"
									id={actor.id}
									label={actor.name}
									variant="inline"
								/>
								<span
									class="d-inline-flex align-items-center gap-1 px-2 py-1 bg-secondary-subtle rounded-2 fs-7 lh-1 text-nowrap"
								>
									{#if group.key === 'source'}
										<i class="bi bi-arrow-bar-right"></i>
									{/if}
									{group.label}
									{#if group.key === 'target'}
										<i class="bi bi-arrow-bar-right"></i>
									{:else if group.key === 'intermediate'}
										<i class="bi bi-arrow-bar-left"></i>
									{/if}
								</span>
							</div>
						{/each}
					{/each}
				</div>
			{:else}
				<span class="small text-body">—</span>
			{/if}
		</div>

		<div class="d-flex flex-column py-2 border-bottom border-secondary-subtle">
			<span class="small text-body-tertiary">Notes</span>
			<span class="small text-body text-break">{link.eventNotes || '—'}</span>
		</div>

		<div class="d-flex flex-column pt-2">
			<span class="small text-body-tertiary">References</span>
			{#if link.references?.length}
				<div class="d-flex flex-wrap gap-1">
					{#each link.references as reference (`${link.id}-reference-${reference.id}`)}
						<EntityMentionLink
							{projectId}
							entity="references"
							id={reference.id}
							label={reference.title}
							variant="inline"
						/>
					{/each}
				</div>
			{:else}
				<span class="small text-body">—</span>
			{/if}
		</div>
	</div>
</div>
