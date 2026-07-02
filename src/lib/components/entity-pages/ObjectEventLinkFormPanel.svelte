<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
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
		onAddEvent = () => {}
	} = $props();
</script>

<div class="vstack gap-3">
	{#if submitError}
		<div class="alert alert-danger py-2 mb-0">{submitError}</div>
	{/if}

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
			<div class="flex-grow-1">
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

	{#each OBJECT_EVENT_ACTOR_ROLES as role (role.key)}
		<div>
			<label class="form-label fw-semibold mb-1" for={`link-${role.key}-actor`}
				>{role.label} Actors</label
			>
			<BaseSelect
				id={`link-${role.key}-actor`}
				bind:value={formState[role.idsField]}
				items={selectOptions.actors ?? []}
				placeholder={`Select ${role.label.toLowerCase()} actors...`}
				inputClass="w-100"
				type="multiple"
				disabled={Boolean(fixedActorId && fixedActorRole === role.key)}
			/>
		</div>
	{/each}

	<div>
		<label class="form-label fw-semibold mb-1" for="link-reference">References</label>
		<BaseSelect
			id="link-reference"
			bind:value={formState.referenceIds}
			items={selectOptions.references ?? []}
			placeholder="Select References..."
			inputClass="w-100"
			type="multiple"
			disabled={Boolean(fixedReferenceId)}
		/>
	</div>

	<div>
		<label class="form-label fw-semibold mb-1" for="link-notes">Notes</label>
		<BaseTextArea id="link-notes" rows={3} bind:value={formState.notes} customClass="w-100" />
	</div>
</div>
