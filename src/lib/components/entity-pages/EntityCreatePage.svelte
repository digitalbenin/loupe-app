<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseKeyValueEditor from '$lib/components/base/BaseKeyValueEditor.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import { createEntityRecord } from '$lib/entities/actions.js';

	let { data } = $props();

	function jsonValueToEntries(value) {
		if (Array.isArray(value)) {
			return value;
		}

		if (!value || typeof value !== 'object') {
			return [];
		}

		return Object.entries(value).map(([key, nextValue]) => ({
			id: crypto.randomUUID(),
			key,
			value: String(nextValue ?? '')
		}));
	}

	function createInitialState() {
		return Object.fromEntries(
			[['projectId', data.projectId]].concat(
				data.config.fields
					.filter((field) => field.type !== 'files')
					.map((field) => [field.name, field.type === 'json' ? jsonValueToEntries(null) : ''])
			)
		);
	}

	let formState = $state(createInitialState());
	let filesByField = $state({});
	let saving = $state(false);
	let submitError = $state('');

	function updateField(name, value) {
		formState[name] = value;
	}

	function updateFiles(name, fileList) {
		const newFiles = Array.from(fileList ?? []);
		if (newFiles.length) {
			filesByField[name] = [...(filesByField[name] || []), ...newFiles];
			const input = document.getElementById(name);
			if (input) input.value = '';
		}
	}

	async function submitForm(event) {
		event.preventDefault();
		submitError = '';
		saving = true;

		try {
			const allFiles = Object.values(filesByField).flat();
			const record = await createEntityRecord(data.entity, formState, allFiles);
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

<section
	class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3"
>
	<div class="d-flex flex-column gap-2">
		<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">{data.config.label}</p>
		<h1 class="mb-0 d-inline-flex align-items-center gap-2 fs-2 fw-bold">
			<span
				class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center p-3 lh-1"
			>
				<i class={`bi bi-${data.config.icon}`}></i>
			</span>
			{data.config.createTitle}
		</h1>
	</div>
	<BaseButton
		class="btn btn-sm btn-outline-secondary"
		icon="arrow-left"
		text="Back to list"
		onClick={() => goto(resolve(`/projects/${data.projectId}/${data.entity}`))}
	/>
</section>

<form class="card border-secondary-subtle" onsubmit={submitForm}>
	<div class="card-body d-flex flex-column gap-3">
		{#if submitError}
			<div class="alert alert-danger">{submitError}</div>
		{/if}

		<div>
			<label class="form-label fw-semibold" for="project-id">Project ID</label>
			<BaseInput
				id="project-id"
				bind:value={formState.projectId}
				readonly
				disabled
				customClass="bg-body-tertiary w-100"
			/>
		</div>

		{#each data.config.fields as field (field.name)}
			<div>
				{#if field.type === 'textarea' || field.type === 'json'}
					{#if field.type === 'json'}
						<label class="form-label fw-semibold mb-1" for={field.name}>{field.label}</label>
						<BaseKeyValueEditor
							bind:entries={formState[field.name]}
							keyLabel={field.keyLabel ?? 'Key'}
							valueLabel={field.valueLabel ?? 'Value'}
							valueType={field.valueType ?? 'text'}
						/>
					{:else}
						<BaseTextArea
							id={field.name}
							label={field.label}
							rows={4}
							bind:value={formState[field.name]}
							customClass="w-100"
						/>
					{/if}
				{:else if field.type === 'entity-select'}
					<label class="form-label fw-semibold" for={field.name}>{field.label}</label>
					<BaseSelect
						value={formState[field.name]}
						items={[{ value: '', label: 'Select...' }, ...(data.selectOptions[field.entity] ?? [])]}
						placeholder="Select..."
						onValueChange={(value) => updateField(field.name, value)}
						inputClass="w-100"
					/>
				{:else if field.type === 'files'}
					<label class="form-label fw-semibold" for={field.name}>{field.label}</label>
					<div class="vstack gap-3">
						{#if filesByField[field.name]?.length}
							<div class="d-flex flex-wrap gap-2 align-items-center">
								{#each filesByField[field.name] as file (file.name + file.lastModified)}
									<div class="position-relative d-inline-block">
										<AssetViewer file={file} />
										<button
											type="button"
											class="btn btn-sm btn-danger position-absolute top-0 end-0 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
											style="width: 24px; height: 24px; transform: translate(30%, -30%); z-index: 10;"
											onclick={() => {
												filesByField[field.name] = filesByField[field.name].filter(f => f !== file);
											}}
											aria-label="Remove asset"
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
					<label class="form-label fw-semibold" for={field.name}>{field.label}</label>
					<BaseInput
						id={field.name}
						bind:value={formState[field.name]}
						required={field.required}
						customClass="w-100"
					/>
				{/if}
			</div>
		{/each}

		<div class="d-flex justify-content-md-end">
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="floppy"
				text={saving ? `Saving ${data.config.singular}...` : `Create ${data.config.singular}`}
				type="submit"
				disabled={saving}
				loading={saving}
			/>
		</div>
	</div>
</form>
