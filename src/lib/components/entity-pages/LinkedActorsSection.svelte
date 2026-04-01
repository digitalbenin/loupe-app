<script>
	import EntityMentionLink from './EntityMentionLink.svelte';

	let { linkedActors = [], linkedDataError = '', projectId } = $props();
</script>

<div class="card border-secondary-subtle">
	<div class="card-header bg-transparent border-bottom-0 pt-3 pb-0">
		<h2 class="h4 mb-0"><i class="bi bi-people me-2"></i>Linked Actors</h2>
	</div>

	<div class="card-body">
		{#if linkedDataError}
			<div class="alert alert-danger">{linkedDataError}</div>
		{:else if linkedActors.length === 0}
			<p class="mb-0 text-body-secondary">No linked actors found.</p>
		{:else}
			<div class="list-group list-group-flush">
				{#each linkedActors as actor (`${actor.actorId}-${actor.actorName}`)}
					<div class="list-group-item px-0 py-3 d-flex flex-column gap-2">
						<div>
							<span class="fw-semibold">Actor:</span>
							<EntityMentionLink
								{projectId}
								entity="actors"
								id={actor.actorId}
								label={actor.actorName ?? '—'}
							/>
						</div>
						<div>
							<span class="fw-semibold">Roles:</span> {actor.roles?.length ? actor.roles.join(', ') : '—'}
						</div>
						<div>
							<span class="fw-semibold">Objects:</span>
							<div class="d-flex flex-wrap gap-2 mt-1">
								{#if actor.objects?.length}
									{#each actor.objects as object (`${actor.actorId}-${object.id}`)}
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
							<span class="fw-semibold">References:</span>
							<div class="d-flex flex-wrap gap-2 mt-1">
								{#if actor.references?.length}
									{#each actor.references as reference (`${actor.actorId}-${reference.id}`)}
										<EntityMentionLink
											{projectId}
											entity="references"
											id={reference.id}
											label={reference.title}
										/>
									{/each}
								{:else}
									<span>—</span>
								{/if}
							</div>
						</div>
						<div><span class="fw-semibold">Notes:</span> {actor.notes?.length ? actor.notes.join(', ') : '—'}</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>