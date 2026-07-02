<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { createEntity } from '$lib/api/entity-lifecycle.js';
	import { isEntityFieldRequired, validateEntityForm } from '$lib/entities/validation.js';
	import { normalizeEdtfValue } from '$lib/utils/edtf.js';
	import EntityFormField from '$lib/components/shared/EntityFormField.svelte';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';
	import { jsonValueToEntries, urlListValueToEntries } from '$lib/utils/form-utils.js';

	let { data } = $props();

	function createInitialState() {
		return Object.fromEntries(
			[['projectId', data.projectId]].concat(
				data.config.fields
					.filter(
						(field) => field.type !== 'files' && field.name !== 'id' && field.name !== 'projectId'
					)
					.map((field) => [
						field.name,
						field.type === 'json'
							? jsonValueToEntries(null)
							: field.type === 'url-list'
								? urlListValueToEntries(null)
								: ''
					])
			)
		);
	}

	let formState = $state(createInitialState());
	let filesByField = $state({});
	let validationState = $derived.by(() => validateEntityForm(data.entity, formState, data.config));
	let hasValidationErrors = $derived(validationState.hasErrors);
	let saving = $state(false);
	let submitError = $state('');

	function updateFiles(name, fileList) {
		const newFiles = Array.from(fileList ?? []);
		if (newFiles.length) {
			filesByField[name] = [...(filesByField[name] || []), ...newFiles];
			const input = document.getElementById(name);
			if (input) input.value = '';
		}
	}

	function removeQueuedFile(name, index) {
		filesByField[name] = (filesByField[name] || []).filter((_, itemIndex) => itemIndex !== index);
	}

	function normalizeSpecialFields() {
		for (const field of data.config.fields) {
			if (field.type === 'edtf-interval') {
				formState[field.name] = normalizeEdtfValue(formState[field.name]) ?? '';
			}
		}
	}

	async function submitForm(event) {
		event.preventDefault();
		if (hasValidationErrors || saving) {
			return;
		}

		submitError = '';
		saving = true;

		try {
			normalizeSpecialFields();
			const allFiles = Object.values(filesByField).flat();
			const record = await createEntity(data.entity, formState, allFiles);
			await goto(resolve(`/projects/${data.projectId}/${data.entity}/${record.id}`));
		} catch (error) {
			submitError = error instanceof Error ? error.message : String(error);
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>{data.config.createTitle}</title>
</svelte:head>

<EntityPageHeader
	eyebrow={data.config.label}
	title={data.config.createTitle}
	icon={data.config.icon}
>
	{#snippet actions()}
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			icon="arrow-left"
			text="Back to list"
			onClick={() => goto(resolve(`/projects/${data.projectId}/${data.entity}`))}
		/>
	{/snippet}
</EntityPageHeader>

<form class="card border-secondary-subtle" onsubmit={submitForm}>
	<div class="card-body d-flex flex-column gap-3">
		{#if submitError}
			<div class="alert alert-danger">{submitError}</div>
		{/if}

		{#each data.config.fields.filter((field) => field.name !== 'id' && field.name !== 'projectId') as field (field.name)}
			<EntityFormField
				{field}
				bind:value={formState[field.name]}
				error={validationState.fieldErrors[field.name] ?? ''}
				required={isEntityFieldRequired(data.entity, field.name)}
				selectItems={data.selectOptions[field.entity] ?? []}
				files={filesByField[field.name] ?? []}
				onFilesSelected={updateFiles}
				onRemoveFile={removeQueuedFile}
			/>
		{/each}

		<div class="d-flex justify-content-md-end">
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="floppy"
				text={saving ? `Saving ${data.config.singular}...` : `Create ${data.config.singular}`}
				type="submit"
				disabled={saving || hasValidationErrors}
				loading={saving}
			/>
		</div>
	</div>
</form>
