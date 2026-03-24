<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import { createObjectEventLink, updateObjectEventLink } from '$lib/entities/actions.js';

	let {
		open = $bindable(false),
		projectId,
		selectOptions = {},
		fixedObjectId = null,
		fixedEventId = null,
		fixedActorId = null,
		fixedReferenceId = null,
		link = null,
		onSaved = () => {}
	} = $props();

	let saving = $state(false);
	let submitError = $state('');
	let formState = $state({
		objectIds: [],
		eventId: '',
		actorIds: [],
		referenceIds: [],
		notes: '',
		projectId: ''
	});

	function mergeFixedValue(list, fixedValue) {
		return fixedValue ? Array.from(new Set([fixedValue, ...(Array.isArray(list) ? list : [])])) : list;
	}

	$effect(() => {
		if (!open) {
			return;
		}

		formState = {
			objectIds: mergeFixedValue(link?.objectIds ?? [], fixedObjectId) ?? [],
			eventId: fixedEventId ?? link?.eventId ?? '',
			actorIds: mergeFixedValue(link?.actorIds ?? [], fixedActorId) ?? [],
			referenceIds: mergeFixedValue(link?.referenceIds ?? [], fixedReferenceId) ?? [],
			notes: link?.notes ?? '',
			projectId
		};
		submitError = '';
	});

	async function handleSubmit() {
		submitError = '';

		if (!formState.objectIds.length || !formState.eventId) {
			submitError = 'At least one object and one event are required.';
			return;
		}

		saving = true;

		try {
			if (link?.id) {
				await updateObjectEventLink(link.id, formState);
			} else {
				await createObjectEventLink(formState);
			}
			open = false;
			onSaved();
		} catch (error) {
			submitError = error.message || String(error);
		} finally {
			saving = false;
		}
	}
</script>

<BaseAlertDialog bind:open>
	{#snippet title()}
		{link?.id ? 'Edit Link' : 'Add Link'}
	{/snippet}

	{#snippet description()}
		{link?.id
			? 'Update the link between this object and event, including actor, reference, and notes.'
			: 'Create a link between an object and an event, with optional actor, reference, and notes.'}
	{/snippet}

	<div class="vstack gap-3 mt-3">
		{#if submitError}
			<div class="alert alert-danger py-2">{submitError}</div>
		{/if}

		<div>
			<label class="form-label fw-semibold mb-1" for="link-object">Objects</label>
			<BaseSelect
				id="link-object"
				bind:value={formState.objectIds}
				items={selectOptions.objects ?? []}
				placeholder="Select Objects..."
				inputClass="w-100"
				type="multiple"
				disabled={Boolean(fixedObjectId)}
			/>
		</div>

		<div>
			<label class="form-label fw-semibold mb-1" for="link-event">Event</label>
			<BaseSelect
				id="link-event"
				bind:value={formState.eventId}
				items={selectOptions.events ?? []}
				placeholder="Select Event..."
				inputClass="w-100"
				disabled={Boolean(fixedEventId)}
			/>
		</div>

		<div>
			<label class="form-label fw-semibold mb-1" for="link-actor">Actors</label>
			<BaseSelect
				id="link-actor"
				bind:value={formState.actorIds}
				items={selectOptions.actors ?? []}
				placeholder="Select Actors..."
				inputClass="w-100"
				type="multiple"
				disabled={Boolean(fixedActorId)}
			/>
		</div>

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

	{#snippet footer()}
		<BaseButton class="btn btn-outline-secondary" text="Cancel" onClick={() => (open = false)} />
		<BaseButton
			class="btn btn-primary"
			text={link?.id ? 'Save Link' : 'Create Link'}
			loading={saving}
			onClick={handleSubmit}
		/>
	{/snippet}
</BaseAlertDialog>