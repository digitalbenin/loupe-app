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
		link = null,
		onSaved = () => {}
	} = $props();

	let saving = $state(false);
	let submitError = $state('');
	let formState = $state({
		objectId: '',
		eventId: '',
		actorId: '',
		referenceId: '',
		notes: '',
		projectId: ''
	});

	function resetForm() {
		formState = {
			objectId: fixedObjectId ?? link?.objectId ?? '',
			eventId: fixedEventId ?? link?.eventId ?? '',
			actorId: link?.actorId ?? '',
			referenceId: link?.referenceId ?? '',
			notes: link?.notes ?? '',
			projectId
		};
		submitError = '';
	}

	$effect(() => {
		if (open) {
			resetForm();
		}
	});

	async function handleSubmit() {
		submitError = '';

		if (!formState.objectId || !formState.eventId) {
			submitError = 'Object and event are required.';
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
			<label class="form-label fw-semibold mb-1" for="link-actor">Actor</label>
			<BaseSelect
				id="link-actor"
				bind:value={formState.actorId}
				items={selectOptions.actors ?? []}
				placeholder="Select Actor..."
				inputClass="w-100"
			/>
		</div>

		<div>
			<label class="form-label fw-semibold mb-1" for="link-reference">Reference</label>
			<BaseSelect
				id="link-reference"
				bind:value={formState.referenceId}
				items={selectOptions.references ?? []}
				placeholder="Select Reference..."
				inputClass="w-100"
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