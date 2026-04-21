<script>
	import EntityFormField from '$lib/components/entity-pages/EntityFormField.svelte';
	import { isEntityFieldRequired } from '$lib/entities/validation.js';

	let {
		formId = 'inline-event-create-form',
		formState = $bindable(),
		fields = [],
		validationState = { fieldErrors: {}, hasErrors: false },
		submitError = '',
		selectOptions = {},
		onSubmit = () => {}
	} = $props();
</script>

<form id={formId} class="vstack gap-3" onsubmit={onSubmit}>
	{#if submitError}
		<div class="alert alert-danger py-2 mb-0">{submitError}</div>
	{/if}

	{#each fields as field (field.name)}
		<EntityFormField
			{field}
			bind:value={formState[field.name]}
			error={validationState.fieldErrors[field.name] ?? ''}
			required={isEntityFieldRequired('events', field.name)}
			selectItems={field.entity ? selectOptions[field.entity] ?? [] : []}
		/>
	{/each}
</form>