<script>
	import { invalidateAll } from '$app/navigation';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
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

	function getActorGroups(link) {
		return OBJECT_EVENT_ACTOR_ROLES.map((role) => ({
			key: role.key,
			label: role.label,
			actors: Array.isArray(link?.[role.actorsField]) ? link[role.actorsField] : []
		})).filter((actorGroup) => actorGroup.actors.length > 0);
	}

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
			<div class="table-responsive">
				<table class="table align-middle mb-0">
					<thead>
						<tr>
							{#if entityType !== 'objects'}
								<th style="width: 24%;">Objects</th>
							{/if}
							<th style="width: 18%;">Event</th>
							{#if entityType !== 'actors'}
								<th style="width: 18%;">Actors</th>
							{/if}
							{#if entityType !== 'references'}
								<th style="width: 24%;">References</th>
							{/if}
							<th>Notes</th>
							<th class="text-end">Actions</th>
						</tr>
					</thead>
					<tbody>
						{#each linkedEvents as link (link.id)}
							{@const actorGroups = getActorGroups(link)}
							<tr>
								{#if entityType !== 'objects'}
									<td>
										<div class="d-flex flex-column align-items-start gap-1">
											{#if link.objects?.length}
												{#each link.objects as object (`${link.id}-${object.id}`)}
													<EntityMentionLink projectId={projectId} entity="objects" id={object.id} label={object.title} media={object.media ?? []} showThumbnail={true} thumbnailSize={28} truncate={true} />
												{/each}
											{:else}
												<span>—</span>
											{/if}
										</div>
									</td>
								{/if}
								<td>
									<EntityMentionLink projectId={projectId} entity="events" id={link.eventId} label={link.eventTitle ?? '—'} truncate={true} />
								</td>
								{#if entityType !== 'actors'}
									<td>
										<div class="d-flex flex-column align-items-start gap-1">
											{#if actorGroups.length}
												{#each actorGroups as actorGroup (`${link.id}-${actorGroup.key}`)}
													<div class="d-flex flex-column align-items-start gap-1">
														<div class="small text-uppercase text-body-secondary fw-semibold">{actorGroup.label}</div>
														{#each actorGroup.actors as actor (`${link.id}-${actorGroup.key}-${actor.id}`)}
															<EntityMentionLink projectId={projectId} entity="actors" id={actor.id} label={actor.name} truncate={true} />
														{/each}
													</div>
												{/each}
											{:else}
												<span>—</span>
											{/if}
										</div>
									</td>
								{/if}
								{#if entityType !== 'references'}
									<td>
										<div class="d-flex flex-column align-items-start gap-1">
											{#if link.references?.length}
												{#each link.references as reference (`${link.id}-${reference.id}`)}
													<EntityMentionLink projectId={projectId} entity="references" id={reference.id} label={reference.title} media={reference.media ?? []} showThumbnail={true} thumbnailSize={28} truncate={true} />
												{/each}
											{:else}
												<span>—</span>
											{/if}
										</div>
									</td>
								{/if}
								<td class="text-break">{link.notes ?? '—'}</td>
								<td class="text-end text-nowrap">
									<div class="d-inline-flex gap-2">
										<BaseButton class="btn btn-sm btn-outline-secondary" icon="pencil" text="Edit" onClick={() => promptEdit(link)} />
										<BaseButton class="btn btn-sm btn-outline-danger" icon="trash" text="Delete" onClick={() => promptDelete(link)} />
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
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