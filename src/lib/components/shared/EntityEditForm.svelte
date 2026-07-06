<script>
	import { invalidateAll } from '$app/navigation';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { updateEntity } from '$lib/api/entity-lifecycle.js';
	import { isEntityFieldRequired, validateEntityForm } from '$lib/entities/validation.js';
	import { normalizeEdtfValue } from '$lib/utils/edtf.js';
	import EntityFormField from '$lib/components/shared/EntityFormField.svelte';
	import { jsonValueToEntries, urlListValueToEntries } from '$lib/utils/form-utils.js';
	import { watch } from 'runed';

	let { record, config, entity, selectOptions, projectId } = $props();

	function getInitialState() {
		return Object.fromEntries(
			config.fields.map((f) => {
				if (f.type === 'files') {
					return [f.name, (record[f.name] || []).slice()];
				}
				return [
					f.name,
					f.type === 'json'
						? jsonValueToEntries(record[f.name])
						: f.type === 'url-list'
							? urlListValueToEntries(record[f.name])
							: (record[f.name] ?? '')
				];
			})
		);
	}

	function compareState(obj1, obj2) {
		const replacer = (key, value) => (key === 'id' ? undefined : value);
		return JSON.stringify(obj1, replacer) === JSON.stringify(obj2, replacer);
	}

	let originalState = $state(getInitialState());
	let formState = $state(getInitialState());
	let filesByField = $state({});

	let isDirty = $derived(
		!compareState(formState, originalState) || Object.values(filesByField).flat().length > 0
	);
	let validationState = $derived.by(() => validateEntityForm(entity, formState, config));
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

	function removeExistingFile(name, index) {
		formState[name] = (formState[name] || []).filter((_, itemIndex) => itemIndex !== index);
	}

	function removeQueuedFile(name, index) {
		filesByField[name] = (filesByField[name] || []).filter((_, itemIndex) => itemIndex !== index);
	}

	function normalizeSpecialFields() {
		for (const field of config.fields) {
			if (field.type === 'edtf-interval') {
				formState[field.name] = normalizeEdtfValue(formState[field.name]) ?? '';
			}
		}
	}

	watch(
		() => record,
		() => {
			const newState = getInitialState();
			if (!compareState(originalState, newState)) {
				originalState = newState;
				formState = JSON.parse(JSON.stringify(originalState));
			}
		}
	);

	async function saveEdits(event) {
		event?.preventDefault();
		if (!isDirty || hasValidationErrors) return;

		submitError = '';
		saving = true;

		submitError = '';
		saving = true;

		normalizeSpecialFields();

		if (config.projectScoped) {
			formState.projectId = projectId;
		}

		const allFiles = Object.values(filesByField).flat();
		const result = await updateEntity(entity, record.id, formState, allFiles);

		if (result.error) {
			submitError = result.error;
		} else {
			originalState = getInitialState();
			formState = JSON.parse(JSON.stringify(originalState));
			filesByField = {};
			await invalidateAll();
		}
		saving = false;
	}
</script>

<div class="card border-secondary-subtle">
	<div
		class="card-header bg-transparent border-bottom-0 pt-3 pb-0 d-flex justify-content-between align-items-center"
	>
		<h2 class="h4 mb-0"><i class="bi bi-card-list me-2"></i>Details</h2>
	</div>
	<div class="card-body d-flex flex-column gap-3">
		<form class="vstack gap-3" onsubmit={saveEdits}>
			{#if submitError}
				<div class="alert alert-danger py-2">{submitError}</div>
			{/if}

			{#each config.fields as field (field.name)}
				{#if field.name !== 'id' && field.name !== 'projectId'}
					<EntityFormField
						{field}
						bind:value={formState[field.name]}
						error={validationState.fieldErrors[field.name] ?? ''}
						required={isEntityFieldRequired(entity, field.name)}
						selectItems={selectOptions[field.entity] ?? []}
						showSecondaryEdtfSummary={entity === 'events' && field.name === 'dateEdtf'}
						files={filesByField[field.name] ?? []}
						onFilesSelected={updateFiles}
						onRemoveExisting={removeExistingFile}
						onRemoveFile={removeQueuedFile}
					/>
				{/if}
			{/each}
			<div class="d-flex justify-content-end mt-2">
				<BaseButton
					class="btn btn-primary"
					type="submit"
					text="Save Changes"
					loading={saving}
					disabled={!isDirty || hasValidationErrors}
				/>
			</div>
		</form>
	</div>
</div>
