<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import { IconCirclePlus } from '@tabler/icons-svelte';
	import { createEntity } from '$lib/api/entity-lifecycle.js';
	import { getEntityConfig } from '$lib/config/entities.js';
	import { validateEntityForm } from '$lib/entities/validation.js';

	let { isOpen = $bindable(), onSuccess } = $props();

	const projectConfig = getEntityConfig('projects');

	let formState = $state({
		title: '',
		description: ''
	});
	let validationState = $derived.by(() => validateEntityForm('projects', formState, projectConfig));
	let hasValidationErrors = $derived(validationState.hasErrors);
	let saving = $state(false);
	let submitError = $state('');

	function closeModal() {
		if (saving) {
			return;
		}

		isOpen = false;
		submitError = '';
		formState.title = '';
		formState.description = '';
	}

	async function submitForm(event) {
		event.preventDefault();
		if (hasValidationErrors || saving) {
			return;
		}

		submitError = '';
		saving = true;

		try {
			const result = await createEntity('projects', formState);

			if (result.error) {
				submitError = result.error;
			} else {
				closeModal();
				onSuccess?.(result.data);
			}
		} catch (error) {
			submitError = error instanceof Error ? error.message : String(error);
		} finally {
			saving = false;
		}
	}
</script>

<BaseModal bind:isOpen size="md">
	{#snippet header()}
		Create Project
	{/snippet}

	{#snippet body()}
		<form id="create-project-form" class="d-flex flex-column gap-3" onsubmit={submitForm}>
			{#if submitError}
				<div class="alert alert-danger mb-0">{submitError}</div>
			{/if}

			<div>
				<label class="form-label fw-semibold" for="project-title">Title *</label>
				<BaseInput
					id="project-title"
					bind:value={formState.title}
					required={true}
					customClass="w-100"
				/>
				{#if validationState.fieldErrors.title}
					<div class="small text-danger mt-1">{validationState.fieldErrors.title}</div>
				{/if}
			</div>

			<div>
				<BaseTextArea
					id="project-description"
					bind:value={formState.description}
					label="Description"
					rows={4}
				/>
			</div>
		</form>
	{/snippet}

	{#snippet actions()}
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			text="Cancel"
			onClick={closeModal}
			disabled={saving}
		/>
		<BaseButton
			class="btn btn-sm btn-primary"
			iconComponent={IconCirclePlus}
			text={saving ? 'Saving...' : 'Create project'}
			type="submit"
			form="create-project-form"
			disabled={saving || hasValidationErrors}
			loading={saving}
		/>
	{/snippet}
</BaseModal>
