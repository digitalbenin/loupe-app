<script>
	import { invalidateAll } from '$app/navigation';
	import { flip } from 'svelte/animate';
	import { draggable, droppable } from '@thisux/sveltednd';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import DeleteEntityDialog from './DeleteEntityDialog.svelte';
	import EntityMentionLink from './EntityMentionLink.svelte';
	import ObjectEventLinkDialog from './ObjectEventLinkDialog.svelte';
	import { deleteObjectEventLink, reorderObjectEventLinks } from '$lib/entities/actions.js';

	let { linkedEvents = [], linkedDataError = '', sourceId, projectId, selectOptions, entityType } = $props();

	let showAddDialog = $state(false);
	let showEditDialog = $state(false);
	let showDeleteDialog = $state(false);
	let selectedLink = $state(null);
	let deleteError = $state('');
	let deleting = $state(false);
	let reorderError = $state('');
	let reordering = $state(false);
	let orderedLinkedEvents = $state([]);

	const sourceLabels = {
		objects: { title: 'Linked Events', icon: 'calendar-event' },
		actors: { title: 'Linked Events', icon: 'calendar-event' },
		references: { title: 'Linked Events', icon: 'calendar-event' }
	};

	$effect(() => {
		orderedLinkedEvents = Array.isArray(linkedEvents) ? [...linkedEvents] : [];
		reorderError = '';
	});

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

	function moveLinkInOrder(items, draggedId, targetId, dropPosition = 'before') {
		const draggedIndex = items.findIndex((item) => item.id === draggedId);
		const targetIndex = items.findIndex((item) => item.id === targetId);

		if (draggedIndex === -1 || targetIndex === -1 || draggedIndex === targetIndex) {
			return items;
		}

		const nextItems = [...items];
		const [draggedItem] = nextItems.splice(draggedIndex, 1);
		const baseIndex = nextItems.findIndex((item) => item.id === targetId);
		const insertionIndex = dropPosition === 'after' ? baseIndex + 1 : baseIndex;
		nextItems.splice(insertionIndex, 0, draggedItem);
		return nextItems;
	}

	async function handleReorderDrop(state) {
		if (entityType !== 'objects' || reordering || !state?.draggedItem?.id || !state?.targetContainer) {
			return;
		}

		const draggedLinkId = state.draggedItem.id;
		const targetLinkId = state.targetContainer;
		const dropPosition = state.dropPosition ?? 'before';
		const nextLinkedEvents = moveLinkInOrder(
			orderedLinkedEvents,
			draggedLinkId,
			targetLinkId,
			dropPosition
		);

		if (nextLinkedEvents === orderedLinkedEvents) {
			return;
		}

		const previousLinkedEvents = orderedLinkedEvents;
		orderedLinkedEvents = nextLinkedEvents;
		reordering = true;
		reorderError = '';

		try {
			await reorderObjectEventLinks(
				sourceId,
				nextLinkedEvents.map((link) => link.id)
			);
			await invalidateAll();
		} catch (error) {
			orderedLinkedEvents = previousLinkedEvents;
			reorderError = error.message || String(error);
		} finally {
			reordering = false;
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
		{:else if reorderError}
			<div class="alert alert-danger">{reorderError}</div>
		{:else if linkedEvents.length === 0}
			<p class="mb-0 text-body-secondary">No linked events found.</p>
		{:else}
			<div class="linked-events-list">
				{#each orderedLinkedEvents as link (link.id)}
					{@const actorGroups = getActorGroups(link)}
					<div
						class={`linked-event-item linked-event-item--${entityType}`}
						use:draggable={
							entityType === 'objects'
								? {
									container: link.id,
									dragData: link,
									handle: '.drag-handle',
									disabled: reordering,
									attributes: { draggingClass: 'linked-event-item-dragging' }
								}
								: { container: link.id, dragData: link, disabled: true }
						}
						use:droppable={
							entityType === 'objects'
								? {
									container: link.id,
									disabled: reordering,
									direction: 'vertical',
									callbacks: { onDrop: handleReorderDrop },
									attributes: { dragOverClass: 'linked-event-drop-target' }
								}
								: { container: link.id, disabled: true }
						}
						animate:flip={{ duration: 180 }}
					>
						{#if entityType === 'objects'}
							<div class="linked-event-item__handle-col">
								<button
									type="button"
									class="btn btn-sm btn-link text-body-secondary text-decoration-none p-0 drag-handle linked-event-item__handle"
									aria-label={`Reorder ${link.eventTitle ?? 'event'}`}
									disabled={reordering}
								>
									<i class="bi bi-grip-vertical"></i>
								</button>
							</div>
						{/if}

						{#if entityType !== 'objects'}
							<div class="linked-event-field">
								<div class="linked-event-field__label">Object</div>
								<div class="linked-event-field__value">
									{#if link.object}
										<EntityMentionLink projectId={projectId} entity="objects" id={link.object.id} label={link.object.title} media={link.object.media ?? []} showThumbnail={true} thumbnailSize={28} truncate={true} />
									{:else}
										<span>—</span>
									{/if}
								</div>
							</div>
						{/if}

						<div class="linked-event-field">
							<div class="linked-event-field__label">Event</div>
							<div class="linked-event-field__value">
								<EntityMentionLink projectId={projectId} entity="events" id={link.eventId} label={link.eventTitle ?? '—'} truncate={true} />
							</div>
						</div>

						{#if entityType !== 'actors'}
							<div class="linked-event-field">
								<div class="linked-event-field__label">Actors</div>
								<div class="linked-event-field__value d-flex flex-column align-items-start gap-1">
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
							</div>
						{/if}

						{#if entityType !== 'references'}
							<div class="linked-event-field">
								<div class="linked-event-field__label">References</div>
								<div class="linked-event-field__value d-flex flex-column align-items-start gap-1">
									{#if link.references?.length}
										{#each link.references as reference (`${link.id}-${reference.id}`)}
											<EntityMentionLink projectId={projectId} entity="references" id={reference.id} label={reference.title} media={reference.media ?? []} showThumbnail={true} thumbnailSize={28} truncate={true} />
										{/each}
									{:else}
										<span>—</span>
									{/if}
								</div>
							</div>
						{/if}

						<div class="linked-event-field">
							<div class="linked-event-field__label">Notes</div>
							<div class="linked-event-field__value text-break">{link.notes ?? '—'}</div>
						</div>

						<div class="linked-event-item__actions">
							<div class="linked-event-field__label">Actions</div>
							<div class="d-inline-flex flex-wrap gap-2 justify-content-start justify-content-lg-end">
								<BaseButton class="btn btn-sm btn-outline-secondary" icon="pencil" text="Edit" onClick={() => promptEdit(link)} />
								<BaseButton class="btn btn-sm btn-outline-danger" icon="trash" text="Delete" onClick={() => promptDelete(link)} />
							</div>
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

	<style>
		.linked-events-list {
			display: flex;
			flex-direction: column;
			gap: 0.875rem;
		}

		.linked-event-item {
			display: grid;
			grid-template-columns: var(--linked-event-columns);
			gap: 1rem;
			align-items: start;
			padding: 1rem;
			border: 1px solid var(--bs-border-color);
			border-radius: 0.875rem;
			background: var(--bs-body-bg);
			position: relative;
			transition: border-color 120ms ease, box-shadow 120ms ease, background-color 120ms ease;
		}

		.linked-event-item--objects {
			--linked-event-columns: auto minmax(0, 1.35fr) minmax(0, 1fr) minmax(0, 1fr) minmax(8rem, 0.7fr) auto;
		}

		.linked-event-item--actors {
			--linked-event-columns: minmax(0, 1.1fr) minmax(0, 1.1fr) minmax(0, 1fr) minmax(8rem, 0.7fr) auto;
		}

		.linked-event-item--references {
			--linked-event-columns: minmax(0, 1.1fr) minmax(0, 1.1fr) minmax(0, 1fr) minmax(8rem, 0.7fr) auto;
		}

		.linked-event-field,
		.linked-event-item__actions,
		.linked-event-item__handle-col {
			min-width: 0;
		}

		.linked-event-field {
			display: flex;
			flex-direction: column;
			gap: 0.5rem;
		}

		.linked-event-field__label {
			font-size: 0.72rem;
			font-weight: 700;
			letter-spacing: 0.06em;
			text-transform: uppercase;
			color: var(--bs-secondary-color);
		}

		.linked-event-field__value {
			min-width: 0;
		}

		.linked-event-item__handle-col {
			display: flex;
			justify-content: center;
			padding-top: 1.6rem;
		}

		.linked-event-item__handle {
			cursor: grab;
		}

		.linked-event-item__handle:disabled {
			cursor: default;
		}

		.linked-event-item__actions {
			display: flex;
			flex-direction: column;
			gap: 0.5rem;
			align-items: flex-start;
		}

		:global(.linked-event-item-dragging) {
			opacity: 0.55;
			box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14);
			cursor: grabbing;
		}

		:global(.linked-event-drop-target) {
			background: color-mix(in srgb, var(--bs-primary) 4%, var(--bs-body-bg));
		}

		:global(.linked-event-item.drop-before)::before,
		:global(.linked-event-item.drop-after)::after {
			content: '';
			position: absolute;
			left: 0.875rem;
			right: 0.875rem;
			height: 3px;
			background: var(--bs-primary);
			border-radius: 999px;
			pointer-events: none;
		}

		:global(.linked-event-item.drop-before)::before {
			top: -0.125rem;
		}

		:global(.linked-event-item.drop-after)::after {
			bottom: -0.125rem;
		}

		@media (max-width: 1199.98px) {
			.linked-event-item--objects,
			.linked-event-item--actors,
			.linked-event-item--references {
				--linked-event-columns: 1fr 1fr;
			}

			.linked-event-item__handle-col,
			.linked-event-item__actions {
				grid-column: 1 / -1;
			}

			.linked-event-item__handle-col {
				justify-content: flex-start;
				padding-top: 0;
			}
		}

		@media (max-width: 767.98px) {
			.linked-event-item--objects,
			.linked-event-item--actors,
			.linked-event-item--references {
				--linked-event-columns: 1fr;
			}
		}
	</style>