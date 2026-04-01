<script>
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import EntityMentionLink from './EntityMentionLink.svelte';

	let { linkedReferences = [], linkedDataError = '', projectId } = $props();

	function getActorGroups(reference) {
		return OBJECT_EVENT_ACTOR_ROLES.map((role) => ({
			key: role.key,
			label: role.label,
			actors: reference.actorGroups?.find((group) => group.key === role.key)?.actors ?? []
		})).filter((actorGroup) => actorGroup.actors.length > 0);
	}
</script>

<div class="card border-secondary-subtle">
	<div class="card-header bg-transparent border-bottom-0 pt-3 pb-0">
		<h2 class="h4 mb-0"><i class="bi bi-journal-richtext me-2"></i>Linked References</h2>
	</div>

	<div class="card-body">
		{#if linkedDataError}
			<div class="alert alert-danger">{linkedDataError}</div>
		{:else if linkedReferences.length === 0}
			<p class="mb-0 text-body-secondary">No linked references found.</p>
		{:else}
			<div class="list-group list-group-flush">
				{#each linkedReferences as reference (`${reference.referenceId}-${reference.referenceTitle}`)}
					{@const actorGroups = getActorGroups(reference)}
					<div class="list-group-item px-0 py-3 d-flex flex-column gap-2">
						<div>
							<span class="fw-semibold">Reference:</span>
							<EntityMentionLink
								{projectId}
								entity="references"
								id={reference.referenceId}
								label={reference.referenceTitle ?? '—'}
							/>
						</div>
						<div>
							<span class="fw-semibold">Objects:</span>
							<div class="d-flex flex-wrap gap-2 mt-1">
								{#if reference.objects?.length}
									{#each reference.objects as object (`${reference.referenceId}-${object.id}`)}
										<EntityMentionLink
											{projectId}
											entity="objects"
											id={object.id}
											label={object.title}
										/>
									{/each}
								{:else}
									<span>—</span>
								{/if}
							</div>
						</div>
						<div>
							<span class="fw-semibold">Actors:</span>
							<div class="d-flex flex-column gap-2 mt-1">
								{#if actorGroups.length}
									{#each actorGroups as actorGroup (`${reference.referenceId}-${actorGroup.key}`)}
										<div>
											<div class="small text-uppercase text-body-secondary fw-semibold">{actorGroup.label}</div>
											<div class="d-flex flex-wrap gap-2 mt-1">
												{#each actorGroup.actors as actor (`${reference.referenceId}-${actorGroup.key}-${actor.id}`)}
													<EntityMentionLink
														{projectId}
														entity="actors"
														id={actor.id}
														label={actor.name}
													/>
												{/each}
											</div>
										</div>
									{/each}
								{:else}
									<span>—</span>
								{/if}
							</div>
						</div>
						<div><span class="fw-semibold">Notes:</span> {reference.notes?.length ? reference.notes.join(', ') : '—'}</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>