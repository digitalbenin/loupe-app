<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let {
		view = 'link',
		saving = false,
		eventSaving = false,
		actorSaving = false,
		referenceSaving = false,
		eventHasValidationErrors = false,
		actorHasValidationErrors = false,
		referenceHasValidationErrors = false,
		link = null,
		onCancel = () => {},
		onSaveLink = () => {}
	} = $props();
</script>

{#if view === 'event-create'}
	<BaseButton class="btn btn-outline-secondary" text="Cancel" onClick={onCancel} />
	<BaseButton
		class="btn btn-primary"
		text="Save and set"
		loading={eventSaving}
		disabled={eventSaving || eventHasValidationErrors}
		type="submit"
		form="inline-event-create-form"
	/>
{:else if view === 'actor-create'}
	<BaseButton class="btn btn-outline-secondary" text="Cancel" onClick={onCancel} />
	<BaseButton
		class="btn btn-primary"
		text="Create and select"
		loading={actorSaving}
		disabled={actorSaving || actorHasValidationErrors}
		type="submit"
		form="inline-actor-create-form"
	/>
{:else if view === 'reference-create'}
	<BaseButton class="btn btn-outline-secondary" text="Cancel" onClick={onCancel} />
	<BaseButton
		class="btn btn-primary"
		text="Create and select"
		loading={referenceSaving}
		disabled={referenceSaving || referenceHasValidationErrors}
		type="submit"
		form="inline-reference-create-form"
	/>
{:else}
	<BaseButton class="btn btn-outline-secondary" text="Cancel" onClick={onCancel} />
	<BaseButton
		class="btn btn-primary"
		text={link?.id ? 'Save Link' : 'Create Link'}
		loading={saving}
		onClick={onSaveLink}
	/>
{/if}
