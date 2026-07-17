<script>
	import { invalidateAll } from '$app/navigation';
	import { updateEntity, createEntity } from '$lib/api/entity-lifecycle.js';
	import { isEntityFieldRequired, validateEntityForm } from '$lib/entities/validation.js';
	import { normalizeEdtfValue } from '$lib/utils/edtf.js';
	import EntityFormField from '$lib/components/shared/EntityFormField.svelte';
	import { jsonValueToEntries, urlListValueToEntries } from '$lib/utils/form-utils.js';
	import { watch } from 'runed';

	let {
		record = {},
		config,
		entity,
		selectOptions,
		projectId,
		showSaveButton = true,
		mode = 'edit'
	} = $props();

	function getInitialState() {
		return Object.fromEntries(
			config.fields.map((f) => {
				if (f.type === 'files') {
					return [f.name, (record?.[f.name] || []).slice()];
				}
				return [
					f.name,
					f.type === 'json'
						? jsonValueToEntries(record?.[f.name])
						: f.type === 'url-list'
							? urlListValueToEntries(record?.[f.name])
							: (record?.[f.name] ?? '')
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

	if (mode === 'edit') {
		watch(
			() => record,
			() => {
				const newState = getInitialState();
				if (!compareState(originalState, newState)) {
					originalState = newState;
					formState = $state.snapshot(originalState);
				}
			}
		);
	}

	async function saveEdits(event) {
		event?.preventDefault();
		if (mode === 'edit' && (!isDirty || hasValidationErrors)) return;
		if (mode === 'create' && hasValidationErrors) return;

		submitError = '';
		saving = true;

		normalizeSpecialFields();

		if (config.projectScoped) {
			formState.projectId = projectId;
		}

		const allFiles = $state.snapshot(Object.values(filesByField).flat());
		const plainFormState = $state.snapshot(formState);
		let result;

		if (mode === 'edit') {
			result = await updateEntity(entity, record.id, plainFormState, allFiles);
			if (!result.error) {
				originalState = getInitialState();
				formState = $state.snapshot(originalState);
				filesByField = {};
				await invalidateAll();
			}
		} else {
			result = await createEntity(entity, plainFormState, allFiles);
		}

		saving = false;
		return { error: result.error || '', data: result.data };
	}

	export async function submit() {
		return saveEdits();
	}

	const sections = $derived.by(() => {
		const map = new Map();
		for (const field of config.fields) {
			if (field.name === 'id' || field.name === 'projectId') continue;
			const sectionKey = field.section || 'basic';
			if (!map.has(sectionKey)) {
				map.set(sectionKey, []);
			}
			map.get(sectionKey).push(field);
		}
		return Array.from(map.entries());
	});
</script>

<form class="d-flex flex-column gap-3" onsubmit={saveEdits}>
	{#if submitError}
		<div class="alert alert-danger py-2">{submitError}</div>
	{/if}

	{#each sections as [sectionKey, sectionFields], sectionIndex (sectionKey)}
		<div
			class="d-flex flex-column gap-3 pb-5"
			class:border-bottom={sectionIndex < sections.length - 1}
			class:border-secondary-subtle={sectionIndex < sections.length - 1}
		>
			<p
				class="mb-0 text-uppercase small fw-semibold"
				style="letter-spacing: 0.24px; font-size: 12px;"
			>
				{config.sectionLabels?.[sectionKey] || sectionKey}
			</p>
			<div class="d-flex flex-column gap-3">
				{#each sectionFields as field (field.name)}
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
				{/each}
			</div>
		</div>
	{/each}

	{#if showSaveButton}
		<div class="d-flex justify-content-end mt-2">
			<BaseButton
				class="btn btn-primary"
				type="submit"
				text="Save Changes"
				loading={saving}
				disabled={!isDirty || hasValidationErrors}
			/>
		</div>
	{/if}
</form>
