<script>
	import { invalidateAll } from '$app/navigation';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import EntityMentionLink from '$lib/components/shared/EntityMentionLink.svelte';
	import ObjectEventLinkDialog from '$lib/components/shared/ObjectEventLinkDialog.svelte';
	import { deleteObjectEventLink } from '$lib/api/object-events.js';

	let { linkedObjects = [], linkedDataError = '', eventId, projectId, selectOptions } = $props();

	let showAddDialog = $state(false);
	let showEditDialog = $state(false);
	let showDeleteDialog = $state(false);
	let selectedLink = $state(null);
	let addDialogKey = $state(0);
	let editDialogKey = $state(0);
	let deleteError = $state('');
	let deleting = $state(false);

	function getActorGroups(link) {
		return OBJECT_EVENT_ACTOR_ROLES.map((role) => ({
			key: role.key,
			label: role.label,
			actors: Array.isArray(link?.[role.actorsField]) ? link[role.actorsField] : []
		})).filter((actorGroup) => actorGroup.actors.length > 0);
	}

	function promptEdit(link) {
		selectedLink = link;
		editDialogKey += 1;
		showEditDialog = true;
	}

	function openAddDialog() {
		addDialogKey += 1;
		showAddDialog = true;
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
		<h2 class="h4 mb-0"><i class="bi bi-diagram-3 me-2"></i>Linked Relations</h2>
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			icon="link"
			text="Add Relation"
			onClick={openAddDialog}
		/>
	</div>

	<div class="card-body">
		{#if linkedDataError}
			<div class="alert alert-danger">{linkedDataError}</div>
		{:else if linkedObjects.length === 0}
			<p class="mb-0 text-body-secondary">No linked relations found.</p>
		{:else}
			<div class="w-100 overflow-hidden">
				<table class="table align-middle mb-0 linked-relations-table">
					<thead>
						<tr>
							<th style="width: 35%;">Object</th>
							<th style="width: 18%;">Actors</th>
							<th style="width: 18%;">References</th>
							<th>Notes</th>
							<th class="text-end" style="width: 12%;">Actions</th>
						</tr>
					</thead>
					<tbody>
						{#each linkedObjects as link (link.id)}
							{@const actorGroups = getActorGroups(link)}
							<tr>
								<td class="align-top">
									<div class="d-flex flex-column align-items-start gap-1">
										{#if link.object}
											<EntityMentionLink
												{projectId}
												entity="objects"
												id={link.object.id}
												label={link.object.title}
												media={link.object.media ?? []}
												showThumbnail={true}
												thumbnailSize={28}
												wrap={true}
											/>
										{:else}
											<span>—</span>
										{/if}
									</div>
								</td>
								<td class="align-top">
									<div class="d-flex flex-column align-items-start gap-1">
										{#if actorGroups.length}
											{#each actorGroups as actorGroup (`${link.id}-${actorGroup.key}`)}
												<div class="d-flex flex-column align-items-start gap-1">
													<div class="small text-uppercase text-body-secondary fw-semibold">
														{actorGroup.label}
													</div>
													{#each actorGroup.actors as actor (`${link.id}-${actorGroup.key}-${actor.id}`)}
														<EntityMentionLink
															{projectId}
															entity="actors"
															id={actor.id}
															label={actor.name}
															truncate={true}
														/>
													{/each}
												</div>
											{/each}
										{:else}
											<span>—</span>
										{/if}
									</div>
								</td>
								<td class="align-top">
									<div class="d-flex flex-column align-items-start gap-1">
										{#if link.references?.length}
											{#each link.references as reference (`${link.id}-${reference.id}`)}
												<EntityMentionLink
													{projectId}
													entity="references"
													id={reference.id}
													label={reference.title}
													media={reference.media ?? []}
													showThumbnail={true}
													thumbnailSize={28}
													wrap={true}
												/>
											{/each}
										{:else}
											<span>—</span>
										{/if}
									</div>
								</td>
								<td class="text-break align-top">{link.notes ?? '—'}</td>
								<td class="text-end align-top">
									<div class="d-inline-flex flex-wrap justify-content-end gap-2">
										<BaseButton
											class="btn btn-sm btn-outline-secondary"
											icon="pencil"
											text="Edit"
											onClick={() => promptEdit(link)}
										/>
										<BaseButton
											class="btn btn-sm btn-outline-danger"
											icon="trash"
											text="Delete"
											onClick={() => promptDelete(link)}
										/>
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

{#key addDialogKey}
	<ObjectEventLinkDialog
		bind:open={showAddDialog}
		{projectId}
		{selectOptions}
		fixedEventId={eventId}
		onSaved={() => invalidateAll()}
	/>
{/key}

{#key editDialogKey}
	<ObjectEventLinkDialog
		bind:open={showEditDialog}
		{projectId}
		{selectOptions}
		fixedEventId={eventId}
		link={selectedLink}
		onSaved={() => {
			selectedLink = null;
			invalidateAll();
		}}
	/>
{/key}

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

<style>
	.linked-relations-table {
		width: 100%;
		table-layout: fixed;
	}

	.linked-relations-table td,
	.linked-relations-table th {
		overflow-wrap: anywhere;
		word-break: break-word;
	}
</style>
