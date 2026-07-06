<script>
	import { invalidateAll } from '$app/navigation';
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { createEntity } from '$lib/api/entity-lifecycle.js';
	import { createObjectEventLink, updateObjectEventLink } from '$lib/api/object-events.js';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import { validateEntityForm } from '$lib/entities/validation.js';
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
		onSaved = () => {},
		allowInlineEventCreate = false
	} = $props();

	const EVENT_CONFIG = ENTITY_CONFIG.events;
	const EVENT_FIELDS = EVENT_CONFIG.fields.filter(
		(field) => field.name !== 'id' && field.name !== 'projectId' && field.type !== 'files'
	);

	let saving = $state(false);
	let submitError = $state('');
	let localSelectOptions = $state(cloneSelectOptions());
	let dialogView = $state('link');
	let eventSaving = $state(false);
	let eventSubmitError = $state('');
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
	let eventFormState = $state(createInitialEventState());

	const eventValidationState = $derived.by(() =>
		validateEntityForm('events', eventFormState, EVENT_CONFIG)
	);
	const eventHasValidationErrors = $derived(eventValidationState.hasErrors);

	function cloneSelectOptions(options = {}) {
		return {
			objects: [...(options.objects ?? [])],
			events: [...(options.events ?? [])],
			actors: [...(options.actors ?? [])],
			references: [...(options.references ?? [])]
		};
	}

	function createInitialEventState(currentProjectId = '') {
		return Object.fromEntries([
			['projectId', currentProjectId ?? ''],
			...EVENT_FIELDS.map((field) => [field.name, ''])
		]);
	}

	function createInitialEventStateFrom(getProjectId) {
		return createInitialEventState(getProjectId());
	}

	function createInitialLinkState() {
		return {
			objectId: fixedObjectId ?? link?.objectId ?? '',
			eventId: fixedEventId ?? link?.eventId ?? '',
			...Object.fromEntries(
				OBJECT_EVENT_ACTOR_ROLES.map((role) => [role.idsField, getInitialActorIds(role)])
			),
			referenceIds: mergeFixedValue(link?.referenceIds ?? [], fixedReferenceId) ?? [],
			notes: link?.notes ?? '',
			projectId
		};
	}

	function resetInlineEventState() {
		eventSaving = false;
		eventSubmitError = '';
		eventFormState = createInitialEventState(projectId);
	}

	function getEventOptionLabel(record) {
		return String(record?.title ?? '').trim() || 'untitled';
	}

	function upsertEventOption(option) {
		const nextEvents = [...(localSelectOptions.events ?? [])];
		const existingIndex = nextEvents.findIndex((item) => item.value === option.value);

		if (existingIndex === -1) {
			nextEvents.push(option);
		} else {
			nextEvents[existingIndex] = option;
		}

		localSelectOptions = {
			...localSelectOptions,
			events: nextEvents
		};
	}

	function mergeFixedValue(list, fixedValue) {
		return fixedValue
			? Array.from(new Set([fixedValue, ...(Array.isArray(list) ? list : [])]))
			: list;
	}

	function getInitialActorIds(role) {
		const fallbackActorIds = role.key === 'intermediate' ? (link?.actorIds ?? []) : [];
		const initialValues = link?.[role.idsField] ?? fallbackActorIds;
		const fixedValue = fixedActorRole === role.key ? fixedActorId : null;

		return mergeFixedValue(initialValues, fixedValue) ?? [];
	}

	formState = createInitialLinkState();
	localSelectOptions = cloneSelectOptions((() => selectOptions)());
	eventFormState = createInitialEventStateFrom(() => projectId);

	function openEventCreateView() {
		dialogView = 'event-create';
		eventSubmitError = '';
	}

	function returnToLinkView() {
		dialogView = 'link';
	}

	function cancelInlineEventCreate() {
		resetInlineEventState();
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

	async function handleCreateEvent(event) {
		event?.preventDefault();

		if (eventSaving || eventHasValidationErrors) {
			return;
		}

		eventSubmitError = '';
		eventSaving = true;

		const eventResult = await createEntity('events', eventFormState);
		if (eventResult.error) {
			eventSubmitError = eventResult.error;
		} else {
			const record = eventResult.data;
			const nextOption = {
				value: record.id,
				label: getEventOptionLabel(record)
			};

			upsertEventOption(nextOption);
			formState = {
				...formState,
				eventId: record.id
			};
			resetInlineEventState();
			returnToLinkView();

			try {
				await invalidateAll();
			} catch {
				// Keep the local option list even if the page context refresh fails.
			}
		}
		eventSaving = false;
	}
</script>

<BaseAlertDialog bind:open size="xl">
	{#snippet title()}
		{#if dialogView === 'event-create'}
			Create Event
		{:else}
			{link?.id ? 'Edit Link' : 'Add Link'}
		{/if}
	{/snippet}

	{#snippet description()}
		{#if dialogView === 'event-create'}
			Create the event here, then use Save and set to return to the link with the new event already
			selected.
		{:else}
			{link?.id
				? 'Update the link between this object and event, including source, target, and intermediate actors, references, and notes.'
				: 'Create a link between an object and an event, with optional source, target, and intermediate actors, references, and notes.'}
		{/if}
	{/snippet}

	<div class="mt-3 overflow-hidden position-relative">
		<div
			class="d-flex"
			style={`width: 200%; transform: translateX(${dialogView === 'event-create' ? '-50%' : '0%'}); transition: transform 220ms ease; will-change: transform;`}
		>
			<div
				class="w-50 flex-shrink-0 pe-md-2"
				style="min-width: 0;"
				inert={dialogView !== 'link'}
				aria-hidden={dialogView !== 'link'}
			>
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
					onAddEvent={openEventCreateView}
				/>
			</div>

			<div
				class="w-50 flex-shrink-0 ps-md-2"
				style="min-width: 0;"
				inert={dialogView !== 'event-create'}
				aria-hidden={dialogView !== 'event-create'}
			>
				<ObjectEventInlineEventForm
					formId="inline-event-create-form"
					bind:formState={eventFormState}
					fields={EVENT_FIELDS}
					validationState={eventValidationState}
					submitError={eventSubmitError}
					selectOptions={localSelectOptions}
					onSubmit={handleCreateEvent}
				/>
			</div>
		</div>
	</div>

	{#snippet footer()}
		{#if dialogView === 'event-create'}
			<BaseButton
				class="btn btn-outline-secondary"
				text="Cancel"
				onClick={cancelInlineEventCreate}
			/>
			<BaseButton
				class="btn btn-primary"
				text="Save and set"
				loading={eventSaving}
				disabled={eventSaving || eventHasValidationErrors}
				type="submit"
				form="inline-event-create-form"
			/>
		{:else}
			<BaseButton class="btn btn-outline-secondary" text="Cancel" onClick={() => (open = false)} />
			<BaseButton
				class="btn btn-primary"
				text={link?.id ? 'Save Link' : 'Create Link'}
				loading={saving}
				onClick={handleSubmit}
			/>
		{/if}
	{/snippet}
</BaseAlertDialog>
