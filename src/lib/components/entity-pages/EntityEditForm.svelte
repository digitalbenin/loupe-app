<script>
	import { invalidateAll } from '$app/navigation';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import BaseKeyValueEditor from '$lib/components/base/BaseKeyValueEditor.svelte';
	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import { updateEntityRecord } from '$lib/entities/actions.js';

	let { record, config, entity, selectOptions, projectId } = $props();

	function jsonValueToEntries(value) {
		if (Array.isArray(value)) return value;
		if (!value || typeof value !== 'object') return [];
		return Object.entries(value).map(([key, nextValue]) => ({
			id: crypto.randomUUID(),
			key,
			value: String(nextValue ?? '')
		}));
	}

	function getInitialState() {
		return Object.fromEntries(
			config.fields
				.map((f) => {
					if (f.type === 'files') {
						return [f.name, (record[f.name] || []).slice()];
					}
					return [
						f.name,
						f.type === 'json' ? jsonValueToEntries(record[f.name]) : (record[f.name] ?? '')
					];
				})
		);
	}

	function compareState(obj1, obj2) {
		const replacer = (key, value) => (key === 'id' ? undefined : value);
		return JSON.stringify(obj1, replacer) === JSON.stringify(obj2, replacer);
	}

	let originalState = $state(getInitialState());
	// svelte-ignore state_referenced_locally
	let formState = $state(JSON.parse(JSON.stringify(originalState)));
	let filesByField = $state({});

	let isDirty = $derived(
		!compareState(formState, originalState) || Object.values(filesByField).flat().length > 0
	);
	let saving = $state(false);
	let submitError = $state('');

	function updateFiles(name, fileList) {
		const newFiles = Array.from(fileList ?? []);
		if (newFiles.length) {
			filesByField[name] = [...(filesByField[name] || []), ...newFiles];
			// Clear the input so selecting the same file again triggers change event
			const input = document.getElementById(name);
			if (input) input.value = '';
		}
	}

	$effect(() => {
		const newState = getInitialState();
		if (!compareState(originalState, newState)) {
			originalState = newState;
			formState = JSON.parse(JSON.stringify(originalState));
		}
	});

	async function saveEdits(event) {
		event?.preventDefault();
		if (!isDirty) return;

		submitError = '';
		saving = true;

		try {
			if (config.projectScoped) {
				formState.projectId = projectId;
			}

			const allFiles = Object.values(filesByField).flat();
			await updateEntityRecord(entity, record.id, formState, allFiles);

			originalState = getInitialState();
			formState = JSON.parse(JSON.stringify(originalState));
			filesByField = {};

			await invalidateAll();
		} catch (error) {
			submitError = error.message || String(error);
		} finally {
			saving = false;
		}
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
				{#if field.name !== 'id'}
					<div>
						<label class="form-label fw-semibold mb-1" for={field.name}>{field.label}</label>
						{#if field.type === 'textarea'}
							<BaseTextArea
								id={field.name}
								rows={3}
								bind:value={formState[field.name]}
								customClass="w-100"
							/>
						{:else if field.type === 'json'}
							<BaseKeyValueEditor
								bind:entries={formState[field.name]}
								keyLabel={field.keyLabel ?? 'Key'}
								valueLabel={field.valueLabel ?? 'Value'}
								valueType={field.valueType ?? 'text'}
							/>
						{:else if field.type === 'entity-select'}
							<BaseSelect
								id={field.name}
								bind:value={formState[field.name]}
								options={selectOptions[field.entity] ?? []}
								placeholder={`Select ${field.label}...`}
								customClass="w-100"
							/>
						{:else if field.type === 'files'}
							<div class="vstack gap-3">
								{#if formState[field.name]?.length || filesByField[field.name]?.length}
									<div class="d-flex flex-wrap gap-2 align-items-center">
										{#each formState[field.name] || [] as assetUrl (assetUrl)}
											<div class="position-relative d-inline-block">
												<AssetViewer url={assetUrl} />
												<button
													type="button"
													class="btn btn-sm btn-danger position-absolute top-0 end-0 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
													style="width: 24px; height: 24px; transform: translate(30%, -30%); z-index: 10;"
													onclick={() => {
														formState[field.name] = formState[field.name].filter(url => url !== assetUrl);
													}}
													aria-label="Remove existing asset"
												><i class="bi bi-x fs-6"></i></button>
											</div>
										{/each}
										{#each filesByField[field.name] || [] as file (file.name + file.lastModified)}
											<div class="position-relative d-inline-block">
												<AssetViewer file={file} />
												<button
													type="button"
													class="btn btn-sm btn-danger position-absolute top-0 end-0 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
													style="width: 24px; height: 24px; transform: translate(30%, -30%); z-index: 10;"
													onclick={() => {
														filesByField[field.name] = filesByField[field.name].filter(f => f !== file);
													}}
													aria-label="Remove newly selected asset"
												><i class="bi bi-x fs-6"></i></button>
											</div>
										{/each}
									</div>
								{/if}
								<input
									id={field.name}
									class="form-control"
									type="file"
									accept="image/*,video/*,audio/*"
									multiple
									onchange={(event) => updateFiles(field.name, event.currentTarget.files)}
								/>
							</div>
						{:else}
							<BaseInput id={field.name} bind:value={formState[field.name]} customClass="w-100" />
						{/if}
					</div>
				{/if}
			{/each}
			<div class="d-flex justify-content-end mt-2">
				<BaseButton
					class="btn btn-primary"
					type="submit"
					text="Save Changes"
					loading={saving}
					disabled={!isDirty}
				/>
			</div>
		</form>
	</div>
</div>
