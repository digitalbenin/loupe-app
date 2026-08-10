<script>
	import { invalidateAll } from '$app/navigation';
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { createActor } from '$lib/api/actors.js';
	import { createReference } from '$lib/api/references.js';
	import { getEventLinkedData } from '$lib/api/events.js';
	import DialogCarousel from '$lib/components/shared/DialogCarousel.svelte';
	import ObjectEventLinkDialogChooseStep from '$lib/components/shared/ObjectEventLinkDialogChooseStep.svelte';
	import ObjectEventLinkDialogFooter from '$lib/components/shared/ObjectEventLinkDialogFooter.svelte';
	import ObjectEventLinkDialogSelectStep from '$lib/components/shared/ObjectEventLinkDialogSelectStep.svelte';
	import { createEntity } from '$lib/api/entity-lifecycle.js';
	import { createObjectEventLink, updateObjectEventLink } from '$lib/api/object-events.js';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
	import { EVENT_TYPE_OPTIONS } from '$lib/config/event-types.js';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import { validateEntityForm } from '$lib/entities/validation.js';
	import {
		cloneSelectOptions,
		createInitialActorStateFrom,
		createInitialEventState,
		createInitialEventStateFrom,
		createInitialLinkState,
		getActorOptionLabel,
		getEventOptionLabel,
		getReferenceOptionLabel,
		getInitialActorIds,
		mergeFixedValue
	} from '$lib/utils/object-event-link.js';
	import ObjectEventInlineEntityForm from '$lib/components/shared/ObjectEventInlineEntityForm.svelte';
	import ObjectEventInlineEventForm from '$lib/components/shared/ObjectEventInlineEventForm.svelte';
	import ObjectEventLinkFormPanel from '$lib/components/shared/ObjectEventLinkFormPanel.svelte';

	let {
		open = $bindable(false),
		projectId,
		selectOptions = {},
		fixedObjectId = null,
		fixedEventId = null,
		fixedActorId = null,
		fixedActorRole = 'intermediate',
		fixedReferenceId = null,
		link = null,
		linkedObjectsCount = 0,
		onSaved = () => {},
		allowInlineEventCreate = false
	} = $props();

	const EVENT_CONFIG = ENTITY_CONFIG.events;
	const EVENT_FIELDS = EVENT_CONFIG.fields.filter(
		(field) => field.name !== 'id' && field.name !== 'projectId' && field.type !== 'files'
	);
	const ACTOR_CONFIG = ENTITY_CONFIG.actors;
	const ACTOR_FIELDS = ACTOR_CONFIG.fields.filter(
		(field) => field.name !== 'id' && field.name !== 'projectId' && field.type !== 'files'
	);
	const REFERENCE_CONFIG = ENTITY_CONFIG.references;
	const REFERENCE_FIELDS = REFERENCE_CONFIG.fields.filter(
		(field) => field.name !== 'id' && field.name !== 'projectId' && field.type !== 'files'
	);

	let saving = $state(false);
	let submitError = $state('');
	let eventLinkedObjectsCount = $state(0);
	let localSelectOptions = $state(cloneSelectOptions());
	let dialogView = $state(
		(() => {
			const isCreate = !link?.id;
			const hasFixedEvent = fixedEventId;
			// Object page → adding a link: start with the choose step
			// (create new event vs link existing one).
			if (isCreate && fixedObjectId && !hasFixedEvent) return 'choose';
			return isCreate && hasFixedEvent ? 'select' : 'link';
		})()
	);
	// Where this dialog session started ('choose' | 'select' | 'link'), used to
	// route the back/cancel navigation of nested steps.
	let dialogOrigin = $state(
		(() => {
			const isCreate = !link?.id;
			if (isCreate && fixedObjectId && !fixedEventId) return 'choose';
			return isCreate && fixedEventId ? 'select' : 'link';
		})()
	);
	let eventSaving = $state(false);
	let eventSubmitError = $state('');
	let actorSaving = $state(false);
	let actorSubmitError = $state('');
	let actorCreateRole = $state(null);
	let referenceSaving = $state(false);
	let referenceSubmitError = $state('');
	let formState = $state({
		objectId: '',
		eventId: '',
		sourceActorIds: [],
		targetActorIds: [],
		intermediateActorIds: [],
		referenceIds: [],
		notes: '',
		projectId: ''
	});
	let eventFormState = $state(createInitialEventState(EVENT_FIELDS, ''));
	let actorFormState = $state(createInitialActorStateFrom(ACTOR_FIELDS, () => projectId));
	let referenceFormState = $state(createInitialActorStateFrom(REFERENCE_FIELDS, () => projectId));

	let selectSearch = $state('');
	let selectedIds = $state([]);
	let selectType = $state('');

	const showSelectionStep = $derived.by(() => {
		return !link?.id && fixedEventId;
	});

	const selectionEntity = $derived.by(() => {
		return fixedEventId ? 'objects' : 'events';
	});

	const selectionMode = $derived.by(() => {
		return fixedEventId ? 'multi' : 'single';
	});

	const selectionItems = $derived.by(() => {
		const items = localSelectOptions[selectionEntity] ?? [];
		if (!selectSearch.trim() && !selectType) return [];
		const term = selectSearch.toLowerCase();
		return items
			.filter(
				(item) =>
					(!selectType || item.type === selectType) &&
					(!term || (item.label || '').toLowerCase().includes(term))
			)
			.slice(0, 10);
	});

	const selectionTotalCount = $derived((localSelectOptions[selectionEntity] ?? []).length);

	const selectionCount = $derived(selectedIds.length);

	// Event types that actually have at least one event in this project,
	// kept in the canonical EVENT_TYPE_OPTIONS order (unknown extras appended).
	const availableEventTypes = $derived.by(() => {
		const present = new Set(
			(localSelectOptions.events ?? []).map((option) => option?.type).filter(Boolean)
		);
		const ordered = EVENT_TYPE_OPTIONS.filter((option) => present.has(option.value)).map(
			(option) => option.value
		);
		const extras = [...present].filter(
			(type) => !EVENT_TYPE_OPTIONS.some((option) => option.value === type)
		);
		return [...ordered, ...extras];
	});

	const eventValidationState = $derived.by(() =>
		validateEntityForm('events', eventFormState, EVENT_CONFIG)
	);
	const eventHasValidationErrors = $derived(eventValidationState.hasErrors);

	const actorValidationState = $derived.by(() =>
		validateEntityForm('actors', actorFormState, ACTOR_CONFIG)
	);
	const actorHasValidationErrors = $derived(actorValidationState.hasErrors);

	const referenceValidationState = $derived.by(() =>
		validateEntityForm('references', referenceFormState, REFERENCE_CONFIG)
	);
	const referenceHasValidationErrors = $derived(referenceValidationState.hasErrors);

	function upsertOption(entityKey, option) {
		const next = [...(localSelectOptions[entityKey] ?? [])];
		const existingIndex = next.findIndex((item) => item.value === option.value);

		if (existingIndex === -1) {
			next.push(option);
		} else {
			next[existingIndex] = option;
		}

		localSelectOptions = {
			...localSelectOptions,
			[entityKey]: next
		};
	}

	function resetInlineEventState() {
		eventSaving = false;
		eventSubmitError = '';
		eventFormState = createInitialEventStateFrom(EVENT_FIELDS, () => projectId);
	}

	function resetInlineActorState() {
		actorSaving = false;
		actorSubmitError = '';
		actorFormState = createInitialActorStateFrom(ACTOR_FIELDS, () => projectId);
		actorCreateRole = null;
	}

	function resetInlineReferenceState() {
		referenceSaving = false;
		referenceSubmitError = '';
		referenceFormState = createInitialActorStateFrom(REFERENCE_FIELDS, () => projectId);
	}

	function goToLinkView() {
		if (selectionEntity === 'objects') {
			formState = { ...formState, objectId: selectedIds[0] ?? '' };
		} else {
			formState = { ...formState, eventId: selectedIds[0] ?? '' };
		}
		selectSearch = '';
		dialogView = 'link';
		refreshEventLinkedObjectsCount();
	}

	// Reuses the same API the event detail page loader uses (getEventLinkedData)
	// to resolve how many objects are linked to the selected event. The event
	// page flow already passes this via the `linkedObjectsCount` prop.
	async function refreshEventLinkedObjectsCount() {
		const eventId = formState.eventId || link?.eventId;
		if (!eventId) {
			eventLinkedObjectsCount = 0;
			return;
		}
		try {
			const result = await getEventLinkedData(eventId, projectId);
			eventLinkedObjectsCount = result?.data?.linkedObjects?.length ?? 0;
		} catch {
			// The count is cosmetic — keep the previous value on failure.
		}
	}

	function cancelSelection() {
		selectedIds = [];
		selectSearch = '';
		selectType = '';
		// Object page flow: the selection step sits after the choose step,
		// so cancel goes back there instead of closing the dialog.
		if (dialogOrigin === 'choose') {
			dialogView = 'choose';
			return;
		}
		open = false;
	}

	function chooseCreateNewEvent() {
		dialogView = 'event-create';
		eventSubmitError = '';
	}

	function chooseLinkExistingEvent() {
		selectSearch = '';
		selectedIds = [];
		selectType = '';
		dialogView = 'select';
	}

	formState = (() =>
		createInitialLinkState(
			fixedObjectId,
			fixedEventId,
			fixedActorId,
			fixedActorRole,
			fixedReferenceId,
			link,
			projectId,
			OBJECT_EVENT_ACTOR_ROLES
		))();
	localSelectOptions = cloneSelectOptions((() => selectOptions)());
	eventFormState = createInitialEventStateFrom(EVENT_FIELDS, () => projectId);
	actorFormState = createInitialActorStateFrom(ACTOR_FIELDS, () => projectId);
	referenceFormState = createInitialActorStateFrom(REFERENCE_FIELDS, () => projectId);

	// Refresh once on open (edit mode with a fixed event, or any flow that
	// mounts directly into the link view).
	refreshEventLinkedObjectsCount();

	function openEventCreateView() {
		dialogView = 'event-create';
		eventSubmitError = '';
	}

	function openActorCreateView(role) {
		actorCreateRole = OBJECT_EVENT_ACTOR_ROLES.find((r) => r.key === role) ?? null;
		dialogView = 'actor-create';
		actorSubmitError = '';
	}

	function openReferenceCreateView() {
		dialogView = 'reference-create';
		referenceSubmitError = '';
	}

	function returnToLinkView() {
		dialogView = 'link';
		refreshEventLinkedObjectsCount();
	}

	function cancelInlineEventCreate() {
		resetInlineEventState();
		if (dialogOrigin === 'choose') {
			dialogView = 'choose';
		} else {
			returnToLinkView();
		}
	}

	function cancelInlineActorCreate() {
		resetInlineActorState();
		returnToLinkView();
	}

	function cancelInlineReferenceCreate() {
		resetInlineReferenceState();
		returnToLinkView();
	}

	async function handleSubmit() {
		submitError = '';

		if (!formState.objectId || !formState.eventId) {
			submitError = 'An object and an event are required.';
			return;
		}

		saving = true;

		try {
			if (link?.id) {
				await updateObjectEventLink(link.id, formState);
			} else if (selectedIds.length > 1 && selectionEntity === 'objects') {
				for (const objectId of selectedIds) {
					await createObjectEventLink({ ...formState, objectId });
				}
			} else {
				await createObjectEventLink(formState);
			}
			await onSaved();
			open = false;
		} catch (error) {
			submitError = error.message || String(error);
		} finally {
			saving = false;
		}
	}

	async function afterInlineCreate(record, entityKey, labelFn, updateFormFn, resetFn) {
		const nextOption = { value: record.id, label: labelFn(record) };
		upsertOption(entityKey, nextOption);
		updateFormFn(record);
		resetFn();
		returnToLinkView();
		try {
			await invalidateAll();
		} catch {
			// Keep the local option list even if the page context refresh fails.
		}
	}

	async function handleCreateEvent(event) {
		event?.preventDefault();
		if (eventSaving || eventHasValidationErrors) return;

		eventSubmitError = '';
		eventSaving = true;

		const eventResult = await createEntity('events', eventFormState);
		if (eventResult.error) {
			eventSubmitError = eventResult.error;
		} else {
			await afterInlineCreate(
				eventResult.data,
				'events',
				getEventOptionLabel,
				(r) => {
					formState = { ...formState, eventId: r.id };
				},
				resetInlineEventState
			);
		}
		eventSaving = false;
	}

	async function handleCreateActor(event) {
		event?.preventDefault();
		if (actorSaving || actorHasValidationErrors || !actorCreateRole) return;

		actorSubmitError = '';
		actorSaving = true;

		const actorPayload = {
			...actorFormState,
			id: crypto.randomUUID(),
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString()
		};
		const actorResult = await createActor(actorPayload);
		if (actorResult.error) {
			actorSubmitError = actorResult.error;
		} else {
			const idsField = actorCreateRole.idsField;
			await afterInlineCreate(
				actorResult.data,
				'actors',
				getActorOptionLabel,
				(r) => {
					formState = { ...formState, [idsField]: [...(formState[idsField] ?? []), r.id] };
				},
				resetInlineActorState
			);
		}
		actorSaving = false;
	}

	async function handleCreateReference(event) {
		event?.preventDefault();
		if (referenceSaving || referenceHasValidationErrors) return;

		referenceSubmitError = '';
		referenceSaving = true;

		const referencePayload = {
			...referenceFormState,
			id: crypto.randomUUID(),
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString()
		};
		const referenceResult = await createReference(referencePayload);
		if (referenceResult.error) {
			referenceSubmitError = referenceResult.error;
		} else {
			await afterInlineCreate(
				referenceResult.data,
				'references',
				getReferenceOptionLabel,
				(r) => {
					formState = {
						...formState,
						referenceIds: [...(formState.referenceIds ?? []), r.id]
					};
				},
				resetInlineReferenceState
			);
		}
		referenceSaving = false;
	}

	const dialogTitle = $derived.by(() => {
		if (dialogView === 'choose') return 'Add or link an event';
		if (dialogView === 'select') {
			return fixedEventId
				? 'Select the objects you want to link to this event'
				: 'Select the event you want to link to this object';
		}
		if (dialogView === 'event-create') return 'Create Event';
		if (dialogView === 'actor-create') return 'Create Actor';
		if (dialogView === 'reference-create') return 'Create Reference';
		return 'Add Information to the event';
	});

	const dialogDescription = $derived.by(() => {
		if (dialogView === 'choose') return '';
		if (dialogView === 'select') return '';
		if (dialogView === 'event-create') {
			return 'Create the event here, then use Save and set to return to the link with the new event already selected.';
		}
		if (dialogView === 'actor-create') {
			return `Create the actor here, then use Create and select to return to the link with the new actor already added as ${actorCreateRole?.label ?? ''}.`;
		}
		if (dialogView === 'reference-create') {
			return 'Create the reference here, then use Create and select to return to the link with the new reference already added.';
		}
		return '';
	});
</script>

<BaseAlertDialog bind:open size="lg">
	{#snippet title()}{dialogTitle}{/snippet}
	{#snippet description()}{dialogDescription}{/snippet}

	{#if dialogView === 'choose'}
		<ObjectEventLinkDialogChooseStep
			onCreateNew={chooseCreateNewEvent}
			onLinkExisting={chooseLinkExistingEvent}
		/>
	{:else if dialogView === 'select'}
		<ObjectEventLinkDialogSelectStep
			bind:search={selectSearch}
			bind:selectedIds
			bind:eventType={selectType}
			items={selectionItems}
			entity={selectionEntity}
			mode={selectionMode}
			totalCount={selectionTotalCount}
			availableTypes={availableEventTypes}
		/>
	{:else}
		<DialogCarousel active={dialogView === 'link' ? 'left' : 'right'}>
			{#snippet left()}
				<ObjectEventLinkFormPanel
					bind:formState
					selectOptions={localSelectOptions}
					{fixedObjectId}
					{fixedEventId}
					{fixedActorId}
					{fixedActorRole}
					{fixedReferenceId}
					{submitError}
					{allowInlineEventCreate}
					{link}
					linkedObjectsCount={eventLinkedObjectsCount}
					onAddEvent={openEventCreateView}
					onAddActor={openActorCreateView}
					onAddReference={openReferenceCreateView}
				/>
			{/snippet}
			{#snippet right()}
				{#if dialogView === 'event-create'}
					<ObjectEventInlineEventForm
						formId="inline-event-create-form"
						bind:formState={eventFormState}
						fields={EVENT_FIELDS}
						validationState={eventValidationState}
						submitError={eventSubmitError}
						selectOptions={localSelectOptions}
						onSubmit={handleCreateEvent}
					/>
				{:else if dialogView === 'actor-create'}
					<ObjectEventInlineEntityForm
						formId="inline-actor-create-form"
						entity="actors"
						bind:formState={actorFormState}
						fields={ACTOR_FIELDS}
						validationState={actorValidationState}
						submitError={actorSubmitError}
						onSubmit={handleCreateActor}
					/>
				{:else if dialogView === 'reference-create'}
					<ObjectEventInlineEntityForm
						formId="inline-reference-create-form"
						entity="references"
						bind:formState={referenceFormState}
						fields={REFERENCE_FIELDS}
						validationState={referenceValidationState}
						submitError={referenceSubmitError}
						onSubmit={handleCreateReference}
					/>
				{/if}
			{/snippet}
		</DialogCarousel>
	{/if}

	{#snippet footer()}
		{#if dialogView === 'select'}
			<div class="d-flex align-items-center gap-3 w-100">
				<span class="text-body-secondary small">{selectionCount} selected</span>
				<div class="ms-auto d-flex gap-2">
					<BaseButton class="btn btn-outline-secondary" text="Cancel" onClick={cancelSelection} />
					<BaseButton
						class="btn btn-primary"
						text="Save"
						disabled={selectionCount === 0}
						onClick={goToLinkView}
					/>
				</div>
			</div>
		{:else if dialogView !== 'choose'}
			<ObjectEventLinkDialogFooter
				view={dialogView}
				{saving}
				{eventSaving}
				{actorSaving}
				{referenceSaving}
				{eventHasValidationErrors}
				{actorHasValidationErrors}
				{referenceHasValidationErrors}
				{link}
				onCancel={() => {
					if (dialogView === 'link') {
						open = false;
					} else if (dialogView === 'event-create') {
						cancelInlineEventCreate();
					} else if (dialogView === 'actor-create') {
						cancelInlineActorCreate();
					} else {
						cancelInlineReferenceCreate();
					}
				}}
				onSaveLink={handleSubmit}
			/>
		{/if}
	{/snippet}
</BaseAlertDialog>
