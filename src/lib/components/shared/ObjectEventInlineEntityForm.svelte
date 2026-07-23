<script>
	import EntityFormField from '$lib/components/shared/EntityFormField.svelte';
	import { isEntityFieldRequired } from '$lib/entities/validation.js';

	let {
		formId = 'inline-entity-create-form',
		entity = 'actors',
		formState = $bindable(),
		fields = [],
		validationState = { fieldErrors: {}, hasErrors: false },
		submitError = '',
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
			required={isEntityFieldRequired(entity, field.name)}
		/>
	{/each}
</form>
