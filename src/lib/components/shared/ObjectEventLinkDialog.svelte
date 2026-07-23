<script>
	import { invalidateAll } from '$app/navigation';
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { createActor } from '$lib/api/actors.js';
	import { createReference } from '$lib/api/references.js';
	import DialogCarousel from '$lib/components/shared/DialogCarousel.svelte';
	import ObjectEventLinkDialogFooter from '$lib/components/shared/ObjectEventLinkDialogFooter.svelte';
	import ObjectEventLinkDialogSelectStep from '$lib/components/shared/ObjectEventLinkDialogSelectStep.svelte';
	import { createEntity } from '$lib/api/entity-lifecycle.js';
	import { createObjectEventLink, updateObjectEventLink } from '$lib/api/object-events.js';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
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
	import { formatEdtfIntervalForDisplay } from '$lib/utils/edtf.js';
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
	let localSelectOptions = $state(cloneSelectOptions());
	let dialogView = $state(
		(() => {
			const isCreate = !link?.id;
			const hasFixedEvent = fixedEventId;
			return isCreate && hasFixedEvent ? 'select' : 'link';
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
		if (!selectSearch.trim()) return [];
		const term = selectSearch.toLowerCase();
		return items.filter((item) => (item.label || '').toLowerCase().includes(term)).slice(0, 10);
	});

	const selectionTotalCount = $derived((localSelectOptions[selectionEntity] ?? []).length);

	const selectionCount = $derived(selectedIds.length);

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
	}

	function cancelSelection() {
		selectedIds = [];
		selectSearch = '';
		open = false;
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
	}

	function cancelInlineEventCreate() {
		resetInlineEventState();
		returnToLinkView();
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
		if (dialogView === 'select') {
			return fixedEventId
				? 'Select the objects you want to link to this event'
				: 'Select the event you want to link to this object';
		}
		if (dialogView === 'event-create') return 'Create Event';
		if (dialogView === 'actor-create') return 'Create Actor';
		if (dialogView === 'reference-create') return 'Create Reference';
		return 'Define the connection';
	});

	const dialogDescription = $derived.by(() => {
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
		if (link?.id) {
			return '';
		}
		return 'Create a link between an object and an event, with optional source, target, and intermediate actors, references, and notes.';
	});
</script>

<BaseAlertDialog bind:open size="lg">
	{#snippet title()}{dialogTitle}{/snippet}
	{#snippet description()}{dialogDescription}{/snippet}

	{#if dialogView === 'select'}
		<ObjectEventLinkDialogSelectStep
			bind:search={selectSearch}
			bind:selectedIds
			items={selectionItems}
			entity={selectionEntity}
			mode={selectionMode}
			totalCount={selectionTotalCount}
		/>
	{:else}
		<DialogCarousel active={dialogView === 'link' ? 'left' : 'right'}>
			{#snippet left()}
				{#if link?.id}
					{@const date = link.eventDateEdtf ? formatEdtfIntervalForDisplay(link.eventDateEdtf) : ''}
					<div class="mb-3 vstack gap-1">
						<div class="fw-semibold">
							{link.eventTitle || 'untitled'}
							{#if date && date !== '—'}
								<span class="fw-normal text-body-secondary">({date})</span>
							{/if}
						</div>
						<div class="small text-body-secondary">Linked objects: {linkedObjectsCount}</div>
					</div>
				{/if}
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
					{linkedObjectsCount}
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
						text="Next: Define connection →"
						disabled={selectionCount === 0}
						onClick={goToLinkView}
					/>
				</div>
			</div>
		{:else}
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
