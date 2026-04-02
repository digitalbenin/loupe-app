<script>
	import { invalidateAll } from '$app/navigation';
	import { flip } from 'svelte/animate';
	import { draggable, droppable } from '@thisux/sveltednd';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { EVENT_TYPE_LABELS } from '$lib/config/event-types.js';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import DeleteEntityDialog from './DeleteEntityDialog.svelte';
	import EntityMentionLink from './EntityMentionLink.svelte';
	import ObjectEventLinkDialog from './ObjectEventLinkDialog.svelte';
	import { deleteObjectEventLink, reorderObjectEventLinks } from '$lib/entities/actions.js';
	import { formatEdtfValueForDisplay } from '$lib/utils/edtf.js';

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
	let openDetailsByLinkId = $state({});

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

	function getEventTypeLabel(value) {
		return value ? (EVENT_TYPE_LABELS[value] ?? value) : '—';
	}

	function getEventDateLabel(value) {
		if (!value) {
			return '—';
		}

		return formatEdtfValueForDisplay(value);
	}

	function getEventDatePhrase(value) {
		const label = getEventDateLabel(value);

		return label === '—' ? 'an unknown date' : label;
	}

	function getLocationPhrase(link) {
		const start = String(link?.eventLocationStart ?? '').trim();
		const end = String(link?.eventLocationEnd ?? '').trim();

		if (start && end) {
			return start === end ? `in ${start}` : `from ${start} to ${end}`;
		}

		if (start) {
			return `from ${start}`;
		}

		if (end) {
			return `to ${end}`;
		}

		return 'at an unspecified location';
	}

	function getEventIntro(type) {
		const intros = {
			auction: 'An auction took place',
			barter: 'A barter took place',
			bequest: 'The item passed by bequest',
			'catalogued-for-auction': 'The item was catalogued for auction',
			celebration: 'A celebration took place',
			ceremony: 'A ceremony took place',
			collected: 'The item was collected',
			collection: 'The item entered a collection',
			'colonial-exhibition': 'The item appeared in a colonial exhibition',
			commission: 'The item was commissioned',
			confiscated: 'The item was confiscated',
			damage: 'The item was damaged',
			destroyed: 'The item was destroyed',
			donation: 'The item was donated',
			endowment: 'The item became part of an endowment',
			exchange: 'An exchange took place',
			exhibition: 'The item was exhibited',
			fair: 'The item was shown at a fair',
			'field-collected': 'The item was collected in the field',
			gift: 'The item was given as a gift',
			inheritance: 'The item passed by inheritance',
			loan: 'The item was loaned',
			'long-term-loan': 'The item was placed on long-term loan',
			looted: 'The item was looted',
			lost: 'The item was lost',
			masquerade: 'The item was used in a masquerade',
			production: 'The item was produced',
			'promised-gift': 'The item was promised as a gift',
			purchase: 'The item was purchased',
			rental: 'The item was rented',
			recovered: 'The item was recovered',
			rehoused: 'The item was rehoused',
			restitution: 'The item was restituted',
			'return-of-loan': 'The item was returned from loan',
			'sacred-use': 'The item was used in a sacred context',
			sale: 'The item was sold',
			sequestered: 'The item was sequestered',
			stolen: 'The item was stolen',
			transfer: 'The item was transferred',
			unknown: 'This event records an unspecified occurrence'
		};

		return intros[type] ?? `${getEventTypeLabel(type)} is documented here`;
	}

	function getActorGroupLabel(label) {
		return String(label ?? 'Actors').toLowerCase();
	}

	function getDisplayedLinkedEvents() {
		if (reordering) {
			return Array.isArray(orderedLinkedEvents) ? orderedLinkedEvents : [];
		}

		return Array.isArray(linkedEvents) ? linkedEvents : [];
	}

	function isDetailsOpen(linkId) {
		return Boolean(openDetailsByLinkId[linkId]);
	}

	function handleDetailsToggle(linkId, isOpen) {
		openDetailsByLinkId = {
			...openDetailsByLinkId,
			[linkId]: isOpen
		};
	}

	function handleDragStart(linkId) {
		document.body.classList.add('linked-events-dragging');
	}

	function handleDragEnd() {
		document.body.classList.remove('linked-events-dragging');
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

		const currentLinkedEvents = getDisplayedLinkedEvents();
		const draggedLinkId = state.draggedItem.id;
		const targetLinkId = state.targetContainer;
		const dropPosition = state.dropPosition ?? 'before';
		const nextLinkedEvents = moveLinkInOrder(
			currentLinkedEvents,
			draggedLinkId,
			targetLinkId,
			dropPosition
		);

		if (nextLinkedEvents === currentLinkedEvents) {
			return;
		}

		const previousLinkedEvents = currentLinkedEvents;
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
			<div class="d-flex flex-column gap-3">
				{#each getDisplayedLinkedEvents() as link (link.id)}
					{@const actorGroups = getActorGroups(link)}
					<div
						class="linked-event-item linked-event-drop-row position-relative border rounded-4 bg-body p-3"
						use:draggable={
							entityType === 'objects'
								? {
									container: link.id,
									dragData: link,
									handle: '.drag-handle',
									disabled: reordering,
									callbacks: {
										onDragStart: () => handleDragStart(link.id),
										onDragEnd: () => handleDragEnd()
									},
									attributes: { draggingClass: 'opacity-50 shadow-lg' }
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
							<div class="d-flex flex-column flex-lg-row align-items-start gap-2">
								<div class="d-flex align-items-center justify-content-center text-body-secondary fs-5 flex-shrink-0 pt-1">
									<span
										class="drag-handle linked-event-item__handle text-body-secondary"
										role="presentation"
										aria-hidden="true"
										draggable="false"
									>
										<i class="bi bi-grip-vertical"></i>
									</span>
								</div>

								<div class="d-flex flex-column gap-2 flex-grow-1 min-w-0">
									<div class="d-flex flex-column flex-xl-row align-items-start justify-content-between gap-2">
										<div class="min-w-0 flex-grow-1">
											<div class="fw-bold text-black text-break">
												<EntityMentionLink projectId={projectId} entity="events" id={link.eventId} label={link.eventTitle ?? '—'} wrap={true} variant="text-link" />
											</div>
										</div>

										<div class="d-inline-flex flex-wrap gap-2 flex-shrink-0">
											<BaseButton class="btn btn-sm btn-outline-secondary" icon="pencil" text="Edit" onClick={() => promptEdit(link)} />
											<BaseButton class="btn btn-sm btn-outline-danger" icon="trash" text="Delete" onClick={() => promptDelete(link)} />
										</div>
									</div>

									<p class="mb-0 fw-normal text-black lh-base text-break">
										{getEventIntro(link.eventType)}, dated {getEventDatePhrase(link.eventDateEdtf)}, {getLocationPhrase(link)}, involving
										{#if actorGroups.length}
											{#each actorGroups as actorGroup, actorGroupIndex (`${link.id}-${actorGroup.key}`)}
												{#if actorGroupIndex > 0}<span>; </span>{/if}
												<span> {getActorGroupLabel(actorGroup.label)} </span>
												{#each actorGroup.actors as actor, actorIndex (`${link.id}-${actorGroup.key}-${actor.id}`)}
													{#if actorIndex > 0}<span>, </span>{/if}
													<EntityMentionLink projectId={projectId} entity="actors" id={actor.id} label={actor.name} variant="inline-code" />
												{/each}
											{/each}
										{:else}
											<span> no named actors</span>
										{/if}
										.
									</p>

									<details
										class="mt-0"
										open={isDetailsOpen(link.id)}
										ontoggle={(event) => handleDetailsToggle(link.id, event.currentTarget.open)}
									>
										<summary class="small text-body-secondary">{isDetailsOpen(link.id) ? 'hide details' : 'show details'}</summary>
										<div class="d-flex flex-nowrap align-items-start gap-5 overflow-auto border rounded-3 bg-body-tertiary p-2 mt-1">
											<div class="d-flex flex-column gap-1 flex-shrink-0">
												<div class="small fw-bold text-uppercase text-body-secondary">Date</div>
												<div>{getEventDateLabel(link.eventDateEdtf)}</div>
											</div>

											<div class="d-flex flex-column gap-1 flex-shrink-0">
												<div class="small fw-bold text-uppercase text-body-secondary">Origin</div>
												<div class="text-break">{link.eventLocationStart || '—'}</div>
											</div>

											<div class="d-flex flex-column gap-1 flex-shrink-0">
												<div class="small fw-bold text-uppercase text-body-secondary">Final Place</div>
												<div class="text-break">{link.eventLocationEnd || '—'}</div>
											</div>

											<div class="d-flex flex-column gap-1 flex-shrink-0">
												<div class="small fw-bold text-uppercase text-body-secondary">Event Type</div>
												<div class="text-break">{getEventTypeLabel(link.eventType)}</div>
											</div>

											<div class="d-flex flex-column gap-1 flex-shrink-0">
												<div class="small fw-bold text-uppercase text-body-secondary">Actors</div>
												<div class="d-flex flex-column align-items-start gap-2">
													{#if actorGroups.length}
														{#each actorGroups as actorGroup (`${link.id}-details-${actorGroup.key}`)}
															<div class="d-flex flex-column align-items-start gap-1">
																<div class="small text-uppercase text-body-secondary fw-semibold">{actorGroup.label}</div>
																<div class="d-flex flex-wrap gap-1">
																	{#each actorGroup.actors as actor (`${link.id}-details-${actorGroup.key}-${actor.id}`)}
																		<EntityMentionLink projectId={projectId} entity="actors" id={actor.id} label={actor.name} variant="inline-code" />
																	{/each}
																</div>
															</div>
														{/each}
													{:else}
														<span>—</span>
													{/if}
												</div>
											</div>

											<div class="d-flex flex-column gap-1 flex-shrink-0">
												<div class="small fw-bold text-uppercase text-body-secondary">References</div>
												<div class="d-flex flex-wrap gap-1">
													{#if link.references?.length}
														{#each link.references as reference (`${link.id}-details-reference-${reference.id}`)}
															<EntityMentionLink projectId={projectId} entity="references" id={reference.id} label={reference.title} variant="inline-code" />
														{/each}
													{:else}
														<span>—</span>
													{/if}
												</div>
											</div>
										</div>
									</details>
								</div>
							</div>
						{/if}

						{#if entityType !== 'objects'}
							<div class="row g-3 align-items-start">
								<div class="col-12 col-lg-4">
									<div class="d-flex flex-column gap-2 min-w-0">
										<div class="small fw-bold text-uppercase text-body-secondary">Object</div>
										<div class="min-w-0">
											{#if link.object}
												<EntityMentionLink projectId={projectId} entity="objects" id={link.object.id} label={link.object.title} media={link.object.media ?? []} showThumbnail={true} thumbnailSize={28} truncate={true} />
											{:else}
												<span>—</span>
											{/if}
										</div>
									</div>
								</div>

								<div class="col-12 col-lg-4">
									<div class="d-flex flex-column gap-2 min-w-0">
										<div class="small fw-bold text-uppercase text-body-secondary">Event</div>
										<div class="min-w-0">
											<EntityMentionLink projectId={projectId} entity="events" id={link.eventId} label={link.eventTitle ?? '—'} truncate={true} />
										</div>
									</div>
								</div>

								{#if entityType !== 'actors'}
									<div class="col-12 col-lg-4">
										<div class="d-flex flex-column gap-2 min-w-0">
											<div class="small fw-bold text-uppercase text-body-secondary">Actors</div>
											<div class="d-flex flex-column align-items-start gap-1 min-w-0">
												{#if actorGroups.length}
													{#each actorGroups as actorGroup (`${link.id}-${actorGroup.key}`)}
														<div class="d-flex flex-column align-items-start gap-1 min-w-0">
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
									</div>
								{/if}

								{#if entityType !== 'references'}
									<div class="col-12 col-lg-6">
										<div class="d-flex flex-column gap-2 min-w-0">
											<div class="small fw-bold text-uppercase text-body-secondary">References</div>
											<div class="d-flex flex-column align-items-start gap-1 min-w-0">
												{#if link.references?.length}
													{#each link.references as reference (`${link.id}-${reference.id}`)}
														<EntityMentionLink projectId={projectId} entity="references" id={reference.id} label={reference.title} media={reference.media ?? []} showThumbnail={true} thumbnailSize={28} truncate={true} />
													{/each}
												{:else}
													<span>—</span>
												{/if}
											</div>
										</div>
									</div>
								{/if}

								<div class="col-12 col-lg-6">
									<div class="d-flex flex-column gap-2 min-w-0">
										<div class="small fw-bold text-uppercase text-body-secondary">Notes</div>
										<div class="text-break">{link.notes ?? '—'}</div>
									</div>
								</div>

								<div class="col-12 d-flex flex-column gap-2 align-items-start align-items-lg-end">
									<div class="small fw-bold text-uppercase text-body-secondary">Actions</div>
									<div class="d-inline-flex flex-wrap gap-2 justify-content-start justify-content-lg-end">
										<BaseButton class="btn btn-sm btn-outline-secondary" icon="pencil" text="Edit" onClick={() => promptEdit(link)} />
										<BaseButton class="btn btn-sm btn-outline-danger" icon="trash" text="Delete" onClick={() => promptDelete(link)} />
									</div>
								</div>
							</div>
						{/if}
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
	:global(body.linked-events-dragging),
	:global(body.linked-events-dragging *) {
		cursor: grabbing !important;
	}

	.linked-event-item__handle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.25rem;
		cursor: grab;
		user-select: none;
	}

	.linked-event-item__handle i {
		pointer-events: none;
	}

	:global(.linked-event-drop-row.drop-before)::before,
	:global(.linked-event-drop-row.drop-after)::after {
		content: '';
		position: absolute;
		left: 0.875rem;
		right: 0.875rem;
		height: 3px;
		background: var(--bs-primary);
		border-radius: 999px;
		pointer-events: none;
	}

	:global(.linked-event-drop-row.drop-before)::before {
		top: -0.125rem;
	}

	:global(.linked-event-drop-row.drop-after)::after {
		bottom: -0.125rem;
	}

	:global(.linked-event-drop-target) {
		background: transparent;
	}
</style>
