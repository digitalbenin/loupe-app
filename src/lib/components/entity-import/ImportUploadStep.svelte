<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let {
		definition = null,
		parseError = '',
		parsing = false,
		selectedFile = null,
		onFileChange = () => {},
		onPreview = () => {},
		onBack = () => {}
	} = $props();

	const entityLabel = $derived(definition?.label?.toLowerCase() ?? '');
</script>

<div class="d-flex flex-column gap-3">
	<div>
		<h2 class="h4 mb-2">Prepare the CSV for {entityLabel}</h2>
		<ul class="mb-0 text-body-secondary ps-3">
			{#each definition?.notes ?? [] as note (note)}
				<li>{note}</li>
			{/each}
		</ul>
	</div>

	<div class="bg-body-tertiary rounded p-3 border border-secondary-subtle d-flex flex-column gap-2">
		<div>
			<p class="mb-2 fw-semibold">Sample header</p>
			<code>{definition?.sampleHeader}</code>
		</div>
		{#if definition?.allowedValues?.length}
			<div>
				<p class="mb-2 fw-semibold">Allowed values</p>
				<div class="small text-body-secondary">
					{definition.allowedValues.join(', ')}
				</div>
			</div>
		{/if}
	</div>

	<div class="d-flex flex-column gap-2">
		<label class="form-label fw-semibold mb-0" for="entities-import-file">CSV file</label>
		<input
			id="entities-import-file"
			class="form-control"
			type="file"
			accept=".csv,text/csv"
			onchange={onFileChange}
		/>
		{#if selectedFile}
			<p class="mb-0 small text-body-secondary">Selected file: {selectedFile.name}</p>
		{/if}
	</div>

	{#if parseError}
		<div class="alert alert-danger mb-0">{parseError}</div>
	{/if}

	<div class="d-flex justify-content-between gap-2 flex-wrap">
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			icon="arrow-left"
			text="Change entity"
			onClick={onBack}
		/>
		<BaseButton
			class="btn btn-sm btn-primary"
			icon="file-earmark-arrow-up"
			text={parsing ? 'Reading CSV...' : `Preview ${entityLabel}`}
			onClick={onPreview}
			disabled={parsing}
			loading={parsing}
		/>
	</div>
</div>
