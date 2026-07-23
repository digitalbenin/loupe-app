<script>
	import { IconPlus } from '@tabler/icons-svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import FilterSearchDropdown from '$lib/components/base/FilterSearchDropdown.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';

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
		if (link?.eventTitle) return { title: link.eventTitle, dateEdtf: link.eventDateEdtf };
		const event = (selectOptions.events ?? []).find((e) => e.value === formState.eventId);
		return event ? { title: event.label, dateEdtf: event.dateEdtf } : null;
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

	{#if !isReadOnly && !fixedObjectId}
		<div>
			<label class="form-label fw-semibold mb-1" for="link-object">Object</label>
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
			<label class="form-label fw-semibold mb-1" for="link-event">Event</label>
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

	{#if fixedObjectId && !link?.id}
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
			<FilterSearchDropdown
				items={actorItems}
				bind:selectedIds={formState[role.idsField]}
				label="{role.label} Actors"
				placeholder="Search actors..."
				id={`link-${role.key}-actor`}
			>
				{#snippet labelAction()}
					<button
						type="button"
						class="btn btn-link btn-sm p-0 d-inline-flex align-items-center gap-1"
						onclick={() => onAddActor(role.key)}
					>
						<IconPlus size={14} stroke={1.5} />
						<span>add new</span>
					</button>
				{/snippet}
			</FilterSearchDropdown>
		</div>
	{/each}

	<div>
		<FilterSearchDropdown
			items={referenceItems}
			bind:selectedIds={formState.referenceIds}
			label="References"
			placeholder="Search references..."
			id="link-reference"
			disabled={Boolean(fixedReferenceId)}
		>
			{#snippet labelAction()}
				<button
					type="button"
					class="btn btn-link btn-sm p-0 d-inline-flex align-items-center gap-1"
					onclick={() => onAddReference()}
				>
					<IconPlus size={14} stroke={1.5} />
					<span>add new</span>
				</button>
			{/snippet}
		</FilterSearchDropdown>
	</div>

	<div>
		<label class="form-label fw-semibold mb-1" for="link-notes">Notes</label>
		<BaseTextArea id="link-notes" rows={3} bind:value={formState.notes} customClass="w-100" />
	</div>
</div>
