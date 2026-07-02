<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import { updateEntity } from '$lib/api/entity-lifecycle.js';
	import { getEntityConfig } from '$lib/config/entities.js';
	import { validateEntityForm } from '$lib/entities/validation.js';

	let { data } = $props();
	const projectConfig = getEntityConfig('projects');

	let formState = $state({
		title: '',
		description: ''
	});
	let formSourceProjectId = $state(null);
	let saving = $state(false);
	let submitError = $state('');
	let validationState = $derived.by(() => validateEntityForm('projects', formState, projectConfig));
	let hasValidationErrors = $derived(validationState.hasErrors);

	import { watch } from 'runed';

	watch(
		() => data.projectId,
		(projectId) => {
			if (formSourceProjectId === projectId) {
				return;
			}

			formState.title = data.project.title ?? '';
			formState.description = data.project.description ?? '';
			formSourceProjectId = projectId;
			submitError = '';
		}
	);

	const isDirty = $derived(
		formState.title !== (data.project.title ?? '') ||
			formState.description !== (data.project.description ?? '')
	);

	async function submitForm(event) {
		event.preventDefault();
		if (!isDirty || saving || hasValidationErrors) {
			return;
		}

		submitError = '';
		saving = true;

		try {
			await updateEntity('projects', data.projectId, formState);
			await invalidateAll();
			await goto(resolve(`/projects/${data.projectId}`));
		} catch (error) {
			submitError = error instanceof Error ? error.message : String(error);
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Edit {data.project.title}</title>
</svelte:head>

<section
	class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3"
>
	<div class="d-flex flex-column gap-2">
		<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">Project</p>
		<h1 class="mb-0 d-inline-flex align-items-center gap-2 fs-2 fw-bold">
			<span
				class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center p-3 lh-1"
			>
				<i class="bi bi-pencil-square"></i>
			</span>
			Edit Project
		</h1>
	</div>
	<BaseButton
		class="btn btn-sm btn-outline-secondary"
		icon="arrow-left"
		text="Back to project"
		onClick={() => goto(resolve(`/projects/${data.projectId}`))}
	/>
</section>

<form class="card border-secondary-subtle" onsubmit={submitForm}>
	<div class="card-body d-flex flex-column gap-3">
		{#if submitError}
			<div class="alert alert-danger">{submitError}</div>
		{/if}

		<div>
			<label class="form-label fw-semibold" for="title">Title *</label>
			<BaseInput id="title" bind:value={formState.title} required={true} customClass="w-100" />
			{#if validationState.fieldErrors.title}
				<div class="small text-danger mt-1">{validationState.fieldErrors.title}</div>
			{/if}
		</div>

		<div>
			<BaseTextArea
				id="description"
				bind:value={formState.description}
				label="Description"
				rows={4}
			/>
		</div>

		<div class="d-flex justify-content-md-end">
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="floppy"
				text={saving ? 'Saving...' : 'Save project'}
				type="submit"
				disabled={!isDirty || saving || hasValidationErrors}
				loading={saving}
			/>
		</div>
	</div>
</form>
