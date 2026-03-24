<script>
	import { invalidateAll } from '$app/navigation';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import DeleteEntityDialog from './DeleteEntityDialog.svelte';
	import EntityMentionLink from './EntityMentionLink.svelte';
	import ObjectEventLinkDialog from './ObjectEventLinkDialog.svelte';
	import { deleteObjectEventLink } from '$lib/entities/actions.js';

	let { linkedEvents = [], linkedDataError = '', sourceId, projectId, selectOptions, entityType } = $props();

	let showAddDialog = $state(false);
	let showEditDialog = $state(false);
	let showDeleteDialog = $state(false);
	let selectedLink = $state(null);
	let deleteError = $state('');
	let deleting = $state(false);

	const sourceLabels = {
		objects: { title: 'Linked Events', icon: 'calendar-event' },
		actors: { title: 'Linked Events', icon: 'calendar-event' },
		references: { title: 'Linked Events', icon: 'calendar-event' }
	};

	function promptEdit(link) {
		selectedLink = link;
		showEditDialog = true;
	}

	function promptDelete(link) {
		selectedLink = link;
		deleteError = '';
		showDeleteDialog = true;
	}

	async function handleDelete() {
		if (!selectedLink) return;
		deleting = true;
		deleteError = '';

		try {
			await deleteObjectEventLink(selectedLink.id);
			showDeleteDialog = false;
			selectedLink = null;
			await invalidateAll();
		} catch (error) {
			deleteError = error.message || String(error);
		} finally {
			deleting = false;
		}
	}
</script>

<div class="card border-secondary-subtle">
	<div
		class="card-header bg-transparent border-bottom-0 pt-3 pb-0 d-flex justify-content-between align-items-center"
	>
		<h2 class="h4 mb-0"><i class={`bi bi-${sourceLabels[entityType].icon} me-2`}></i>{sourceLabels[entityType].title}</h2>
		<BaseButton class="btn btn-sm btn-outline-secondary" icon="link" text="Add Link" onClick={() => (showAddDialog = true)} />
	</div>

	<div class="card-body">
		{#if linkedDataError}
			<div class="alert alert-danger">{linkedDataError}</div>
		{:else if linkedEvents.length === 0}
			<p class="mb-0 text-body-secondary">No linked events found.</p>
		{:else}
			<div class="list-group list-group-flush">
				{#each linkedEvents as link (link.id)}
					<div class="list-group-item px-0 py-3 d-flex justify-content-between align-items-start gap-3">
						<div class="d-flex flex-column gap-2">
							{#if entityType !== 'objects'}
								<div>
									<span class="fw-semibold">Objects:</span>
									<div class="d-flex flex-wrap gap-2 mt-1">
										{#if link.objects?.length}
											{#each link.objects as object (`${link.id}-${object.id}`)}
												<EntityMentionLink
													projectId={projectId}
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
							{/if}
							<div>
								<span class="fw-semibold">Event:</span>
								<EntityMentionLink
									projectId={projectId}
									entity="events"
									id={link.eventId}
									label={link.eventTitle ?? '—'}
								/>
							</div>
							{#if entityType !== 'actors'}
								<div>
									<span class="fw-semibold">Actors:</span>
									<div class="d-flex flex-wrap gap-2 mt-1">
										{#if link.actors?.length}
											{#each link.actors as actor (`${link.id}-${actor.id}`)}
												<EntityMentionLink
													projectId={projectId}
													entity="actors"
													id={actor.id}
													label={actor.name}
												/>
											{/each}
										{:else}
											<span>—</span>
										{/if}
									</div>
								</div>
							{/if}
							{#if entityType !== 'references'}
								<div>
									<span class="fw-semibold">References:</span>
									<div class="d-flex flex-wrap gap-2 mt-1">
										{#if link.references?.length}
											{#each link.references as reference (`${link.id}-${reference.id}`)}
												<EntityMentionLink
													projectId={projectId}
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
							{/if}
							<div><span class="fw-semibold">Notes:</span> {link.notes ?? '—'}</div>
						</div>

						<div class="d-inline-flex gap-2">
							<BaseButton class="btn btn-sm btn-outline-secondary" icon="pencil" text="Edit" onClick={() => promptEdit(link)} />
							<BaseButton class="btn btn-sm btn-outline-danger" icon="trash" text="Delete" onClick={() => promptDelete(link)} />
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

<ObjectEventLinkDialog
	bind:open={showAddDialog}
	{projectId}
	{selectOptions}
	fixedObjectId={entityType === 'objects' ? sourceId : null}
	fixedActorId={entityType === 'actors' ? sourceId : null}
	fixedReferenceId={entityType === 'references' ? sourceId : null}
	onSaved={() => invalidateAll()}
/>

<ObjectEventLinkDialog
	bind:open={showEditDialog}
	{projectId}
	{selectOptions}
	fixedObjectId={entityType === 'objects' ? sourceId : null}
	fixedActorId={entityType === 'actors' ? sourceId : null}
	fixedReferenceId={entityType === 'references' ? sourceId : null}
	link={selectedLink}
	onSaved={() => {
		selectedLink = null;
		invalidateAll();
	}}
/>

<DeleteEntityDialog
	bind:open={showDeleteDialog}
	singular="Link"
	loading={deleting}
	error={deleteError}
	onConfirm={handleDelete}
	onCancel={() => {
		selectedLink = null;
		showDeleteDialog = false;
	}}
/>