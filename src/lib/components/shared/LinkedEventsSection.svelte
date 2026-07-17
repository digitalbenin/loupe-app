<script>
	import { invalidateAll } from '$app/navigation';
	import { flip } from 'svelte/animate';
	import { draggable, droppable } from '@thisux/sveltednd';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { EVENT_TYPE_LABELS } from '$lib/config/event-types.js';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import LinkedEventsObjectCard from '$lib/components/shared/LinkedEventsObjectCard.svelte';
	import LinkedEventsRelatedCard from '$lib/components/shared/LinkedEventsRelatedCard.svelte';
	import ObjectEventLinkDialog from '$lib/components/shared/ObjectEventLinkDialog.svelte';
	import { deleteObjectEventLink, reorderObjectEventLinks } from '$lib/api/object-events.js';
	import {
		getGeneratedObjectEventSentence,
		getEventDateLabel,
		getEventDatePhrase,
		getEventIntro,
		getLocationPhrase
	} from '$lib/utils/event-sentences.js';

	let {
		linkedEvents = [],
		linkedDataError = '',
		sourceId,
		projectId,
		selectOptions,
		entityType
	} = $props();

	let showAddDialog = $state(false);
	let showEditDialog = $state(false);
	let showDeleteDialog = $state(false);
	let selectedLink = $state(null);
	let addDialogKey = $state(0);
	let editDialogKey = $state(0);
	let deleteError = $state('');
	let deleting = $state(false);
	let reorderError = $state('');
	let reordering = $state(false);
	let orderedLinkedEvents = $state([]);
	let openDetailsByLinkId = $state({});
	let objectViewMode = $state('cards');
	let copyStatus = $state('idle');
	let copyResetTimeoutId = $state(null);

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

	function getDisplayedLinkedEvents() {
		if (reordering) {
			return Array.isArray(orderedLinkedEvents) ? orderedLinkedEvents : [];
		}

		return Array.isArray(linkedEvents) ? linkedEvents : [];
	}

	const textViewParagraph = $derived.by(() => {
		if (entityType !== 'objects') {
			return '';
		}

		return getDisplayedLinkedEvents()
			.map((link) => {
				const actorGroups = getActorGroups(link);
				return getGeneratedObjectEventSentence({
					type: link.eventType,
					dateEdtf: link.eventDateEdtf,
					locationStart: link.eventLocationStart,
					locationEnd: link.eventLocationEnd,
					actorGroups
				});
			})
			.filter(Boolean)
			.join('\n');
	});

	const textViewRowCount = $derived.by(() =>
		Math.max(textViewParagraph.split('\n').filter(Boolean).length, 3)
	);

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
		editDialogKey += 1;
		showEditDialog = true;
	}

	function openAddDialog() {
		addDialogKey += 1;
		showAddDialog = true;
	}

	function setObjectViewMode(mode) {
		objectViewMode = mode;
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

	async function copyTextViewParagraph() {
		if (!textViewParagraph) {
			return;
		}

		copyStatus = 'copying';

		try {
			await navigator.clipboard.writeText(textViewParagraph);
			copyStatus = 'copied';
		} catch {
			copyStatus = 'error';
		}

		if (copyResetTimeoutId) {
			clearTimeout(copyResetTimeoutId);
		}

		copyResetTimeoutId = setTimeout(() => {
			copyStatus = 'idle';
			copyResetTimeoutId = null;
		}, 1800);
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
		if (
			entityType !== 'objects' ||
			reordering ||
			!state?.draggedItem?.id ||
			!state?.targetContainer
		) {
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

<div class="card border-0 bg-transparent mx-0 px-0">
	<div
		class="card-header bg-transparent border-bottom-0 pt-3 pb-0 d-flex justify-content-between align-items-center mx-0 px-0"
	>
		<h2 class="h4 mb-0">
			<i class={`bi bi-${sourceLabels[entityType].icon} me-2`}></i>{sourceLabels[entityType].title}
		</h2>
		<div class="d-inline-flex flex-wrap gap-2 align-items-center">
			{#if entityType === 'objects'}
				<BaseButton
					class="btn btn-sm btn-outline-secondary"
					icon={objectViewMode === 'text' ? 'grid-3x3-gap' : 'body-text'}
					text={objectViewMode === 'text' ? 'Cards' : 'Text'}
					onClick={() => setObjectViewMode(objectViewMode === 'text' ? 'cards' : 'text')}
				/>
			{/if}
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="link"
				text="Add Link"
				onClick={openAddDialog}
			/>
		</div>
	</div>

	<div class="card-body px-0 mx-0">
		{#if linkedDataError}
			<div class="alert alert-danger">{linkedDataError}</div>
		{:else if reorderError}
			<div class="alert alert-danger">{reorderError}</div>
		{:else if linkedEvents.length === 0}
			<p class="mb-0 text-body-secondary">No linked events found.</p>
		{:else if entityType === 'objects' && objectViewMode === 'text'}
			<div class="d-flex flex-column gap-3">
				<div
					class="d-flex flex-column flex-md-row align-items-md-start justify-content-md-between gap-2"
				>
					<textarea
						class="form-control flex-grow-1"
						rows={textViewRowCount}
						readonly
						spellcheck="false"
						value={textViewParagraph}
					></textarea>
					<div class="d-inline-flex flex-wrap gap-2 flex-shrink-0">
						<BaseButton
							class="btn btn-sm btn-outline-secondary"
							icon={copyStatus === 'copied' ? 'clipboard-check' : 'clipboard'}
							text={copyStatus === 'copied'
								? 'Copied'
								: copyStatus === 'error'
									? 'Copy failed'
									: 'Copy text'}
							onClick={copyTextViewParagraph}
							disabled={copyStatus === 'copying'}
						/>
					</div>
				</div>
			</div>
		{:else}
			<div class="d-flex flex-column gap-3">
				{#each getDisplayedLinkedEvents() as link (link.id)}
					{@const actorGroups = getActorGroups(link)}
					{@const eventDateLabel = getEventDateLabel(link.eventDateEdtf)}
					<div
						class="linked-event-drop-row position-relative border rounded-4 bg-body p-3"
						use:draggable={entityType === 'objects'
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
							: { container: link.id, dragData: link, disabled: true }}
						use:droppable={entityType === 'objects'
							? {
									container: link.id,
									disabled: reordering,
									direction: 'vertical',
									callbacks: { onDrop: handleReorderDrop },
									attributes: { dragOverClass: 'linked-event-drop-target' }
								}
							: { container: link.id, disabled: true }}
						animate:flip={{ duration: 180 }}
					>
						{#if entityType === 'objects'}
							<LinkedEventsObjectCard
								{link}
								{actorGroups}
								{projectId}
								detailsOpen={isDetailsOpen(link.id)}
								onToggleDetails={handleDetailsToggle}
								onEdit={promptEdit}
								onDelete={promptDelete}
								eventType={link.eventType}
								eventIntro={getEventIntro(link.eventType)}
								eventDatePhrase={getEventDatePhrase(link.eventDateEdtf)}
								locationPhrase={getLocationPhrase(link.eventLocationStart, link.eventLocationEnd)}
								{eventDateLabel}
								eventTypeLabel={getEventTypeLabel(link.eventType)}
							/>
						{/if}

						{#if entityType !== 'objects'}
							<LinkedEventsRelatedCard
								{entityType}
								{link}
								{actorGroups}
								{projectId}
								onEdit={promptEdit}
								onDelete={promptDelete}
							/>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

{#key addDialogKey}
	<ObjectEventLinkDialog
		bind:open={showAddDialog}
		{projectId}
		{selectOptions}
		fixedObjectId={entityType === 'objects' ? sourceId : null}
		fixedActorId={entityType === 'actors' ? sourceId : null}
		fixedReferenceId={entityType === 'references' ? sourceId : null}
		allowInlineEventCreate={entityType === 'objects'}
		onSaved={() => invalidateAll()}
	/>
{/key}

{#key editDialogKey}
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
	:global(body.linked-events-dragging),
	:global(body.linked-events-dragging *) {
		cursor: grabbing !important;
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
