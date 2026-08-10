<script>
	import { IconBox, IconPlus, IconX } from '@tabler/icons-svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import FilterSearchDropdown from '$lib/components/base/FilterSearchDropdown.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import { EVENT_TYPE_LABELS, getEventTypeBadgeStyle } from '$lib/config/event-types.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';

	let {
		formState = $bindable(),
		selectOptions = {},
		fixedObjectId = null,
		fixedEventId = null,
		fixedActorId = null,
		fixedActorRole = 'intermediate',
		fixedReferenceId = null,
		submitError = '',
		allowInlineEventCreate = false,
		link = null,
		linkedObjectsCount = 0,
		onAddEvent = () => {},
		onAddActor = () => {},
		onAddReference = () => {}
	} = $props();

	const isReadOnly = $derived(
		Boolean(link?.id) ||
			(Boolean(fixedObjectId || formState.objectId) && Boolean(fixedEventId || formState.eventId))
	);

	const readOnlyEvent = $derived.by(() => {
		if (link?.eventTitle)
			return { title: link.eventTitle, dateEdtf: link.eventDateEdtf, type: link.eventType };
		const event = (selectOptions.events ?? []).find((e) => e.value === formState.eventId);
		return event ? { title: event.label, dateEdtf: event.dateEdtf, type: event.type } : null;
	});

	const readOnlyObject = $derived.by(() => {
		if (link?.object) return link.object;
		const obj = (selectOptions.objects ?? []).find((o) => o.value === formState.objectId);
		return obj ? { title: obj.label, inventoryNumber: obj.inventoryNumber } : null;
	});

	const eventItems = $derived.by(() => {
		return (selectOptions.events ?? []).map((event) => ({
			id: event.value,
			label: event.label
		}));
	});

	const actorItems = $derived.by(() => {
		return (selectOptions.actors ?? []).map((actor) => ({
			id: actor.value,
			label: actor.label
		}));
	});

	const referenceItems = $derived.by(() => {
		return (selectOptions.references ?? []).map((ref) => ({
			id: ref.value,
			label: ref.label
		}));
	});
</script>

<div class="vstack gap-3">
	{#if submitError}
		<div class="alert alert-danger py-2 mb-0">{submitError}</div>
	{/if}

	<!-- Event summary card (Figma): badge + title + date + linked objects -->
	{#if readOnlyEvent}
		<div class="bg-gray-200 rounded p-2 vstack gap-2">
			{#if readOnlyEvent.type}
				<span class="badge align-self-start" style={getEventTypeBadgeStyle(readOnlyEvent.type)}>
					{EVENT_TYPE_LABELS[readOnlyEvent.type] ?? readOnlyEvent.type}
				</span>
			{/if}
			<p class="fw-semibold mb-0">{readOnlyEvent.title || 'untitled'}</p>
			<p class="small text-body-tertiary mb-0">{getEventDatePhrase(readOnlyEvent.dateEdtf)}</p>
			<div class="d-flex align-items-center gap-1">
				<IconBox size={12} stroke={1.5} />
				<span class="small">Linked Objects</span>
				<span class="small text-body-tertiary">{linkedObjectsCount}</span>
			</div>
		</div>
	{/if}

	{#if !isReadOnly && !fixedObjectId}
		<div>
			<label class="form-label mb-2" for="link-object">Object</label>
			<BaseSelect
				id="link-object"
				bind:value={formState.objectId}
				items={selectOptions.objects ?? []}
				placeholder="Select Object..."
				inputClass="w-100"
				disabled={Boolean(fixedObjectId)}
			/>
		</div>

		<div>
			<label class="form-label mb-2" for="link-event">Event</label>
			<div class="d-flex flex-column flex-md-row align-items-stretch gap-2">
				<div class="flex-grow-1 w-100">
					<BaseSelect
						id="link-event"
						bind:value={formState.eventId}
						items={selectOptions.events ?? []}
						placeholder="Select Event..."
						inputClass="w-100"
						disabled={Boolean(fixedEventId)}
					/>
				</div>

				{#if allowInlineEventCreate && !fixedEventId}
					<BaseButton
						class="btn btn-outline-secondary justify-content-center flex-shrink-0"
						icon="plus-lg"
						text="Add Event"
						onClick={onAddEvent}
					/>
				{/if}
			</div>
		</div>
	{/if}

	{#if fixedObjectId && !link?.id && !formState.eventId}
		<div>
			<FilterSearchDropdown
				items={eventItems}
				single={true}
				bind:singleValue={formState.eventId}
				label="Event"
				placeholder="Search events..."
				id="link-event"
			>
				{#snippet labelAction()}
					<button
						type="button"
						class="btn btn-link btn-sm p-0 d-inline-flex align-items-center gap-1"
						onclick={() => onAddEvent()}
					>
						<IconPlus size={14} stroke={1.5} />
						<span>add new</span>
					</button>
				{/snippet}
			</FilterSearchDropdown>
		</div>
	{/if}

	{#each OBJECT_EVENT_ACTOR_ROLES as role (role.key)}
		<div>
			<label class="form-label mb-2" for={`link-${role.key}-actor`}>{role.label} actors</label>
			<div class="d-flex gap-2 align-items-start">
				<div class="flex-grow-1">
					<FilterSearchDropdown
						items={actorItems}
						bind:selectedIds={formState[role.idsField]}
						placeholder="Search actors..."
						id={`link-${role.key}-actor`}
						showSelected={false}
					/>
				</div>
				<button
					type="button"
					class="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-2 flex-shrink-0"
					style="width: 222px;"
					onclick={() => onAddActor(role.key)}
				>
					<IconPlus size={16} stroke={1.5} />
					<span>Create new actor</span>
				</button>
			</div>
			{#if (formState[role.idsField] ?? []).length > 0}
				<div class="d-flex flex-wrap gap-2 mt-2">
					{#each formState[role.idsField] as actorId (actorId)}
						{@const actor = (selectOptions.actors ?? []).find((a) => a.value === actorId)}
						<span class="btn btn-secondary d-inline-flex align-items-center gap-2">
							<button
								type="button"
								class="btn btn-link btn-sm p-0 text-white d-inline-flex align-items-center"
								aria-label={`Remove ${actor?.label ?? actorId}`}
								onclick={() => {
									formState = {
										...formState,
										[role.idsField]: formState[role.idsField].filter((id) => id !== actorId)
									};
								}}
							>
								<IconX size={16} stroke={1.5} />
							</button>
							<span>{actor?.label ?? actorId}</span>
						</span>
					{/each}
				</div>
			{/if}
		</div>
	{/each}

	<div>
		<label class="form-label mb-2" for="link-reference">References</label>
		<div class="d-flex gap-2 align-items-start">
			<div class="flex-grow-1">
				<FilterSearchDropdown
					items={referenceItems}
					bind:selectedIds={formState.referenceIds}
					placeholder="Search references..."
					id="link-reference"
					disabled={Boolean(fixedReferenceId)}
					showSelected={false}
				/>
			</div>
			<button
				type="button"
				class="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-2 flex-shrink-0"
				style="width: 222px;"
				onclick={() => onAddReference()}
			>
				<IconPlus size={16} stroke={1.5} />
				<span>Create new reference</span>
			</button>
		</div>
		{#if (formState.referenceIds ?? []).length > 0}
			<div class="d-flex flex-wrap gap-2 mt-2">
				{#each formState.referenceIds as referenceId (referenceId)}
					{@const reference = (selectOptions.references ?? []).find((r) => r.value === referenceId)}
					<span class="btn btn-secondary d-inline-flex align-items-center gap-2">
						<button
							type="button"
							class="btn btn-link btn-sm p-0 text-white d-inline-flex align-items-center"
							aria-label={`Remove ${reference?.label ?? referenceId}`}
							onclick={() => {
								formState = {
									...formState,
									referenceIds: formState.referenceIds.filter((id) => id !== referenceId)
								};
							}}
						>
							<IconX size={16} stroke={1.5} />
						</button>
						<span>{reference?.label ?? referenceId}</span>
					</span>
				{/each}
			</div>
		{/if}
	</div>

	<div>
		<label class="form-label mb-2" for="link-notes">Notes</label>
		<BaseTextArea
			id="link-notes"
			rows={3}
			bind:value={formState.notes}
			customClass="w-100"
			placeholder="Write here..."
		/>
	</div>
</div>
