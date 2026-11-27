<script>
	import { generateSampleCsv } from '$lib/services/object-import.js';
	import MediaUploadSection from '$lib/components/shared/MediaUploadSection.svelte';

	let {
		definition = null,
		parseError = '',
		parseResult = null,
		parsing = false,
		selectedFile = null,
		onFileSelect = () => {}
	} = $props();

	const entityLabel = $derived(definition?.label?.toLowerCase() ?? '');
	const entity = $derived(definition?.entity ?? '');
	const rowCount = $derived(parseResult?.records.length ?? 0);
	const rowErrors = $derived(parseResult?.rowErrors ?? []);

	function handleDownloadSample(e) {
		e.preventDefault();
		const csv = generateSampleCsv(entity);
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `${entityLabel}-sample.csv`;
		a.click();
		URL.revokeObjectURL(url);
	}

	function handleFilesDrop(files) {
		if (files?.length) {
			onFileSelect(files[0]);
		}
	}
</script>

<div class="d-flex flex-column gap-3">
	<div class="d-flex flex-column gap-2">
		<h3
			class="h3 mb-0"
			style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
		>
			Prepare the CSV for {entityLabel}
		</h3>

		<ul class="mb-0 ps-3">
			<li>
				<button
					type="button"
					onclick={handleDownloadSample}
					class="btn btn-link p-0 border-0 align-baseline text-body text-decoration-underline"
					>Download</button
				>
				the template in tabular format
			</li>
			{#each (definition?.notes ?? []).filter((n) => entity === 'objects' || !n.includes('semicolons')) as note (note)}
				<li>{note}</li>
			{/each}
		</ul>
	</div>

	{#if definition?.allowedValues?.length}
		<div>
			<p class="mb-1 fw-semibold small">Allowed values</p>
			<div class="small text-secondary">
				{definition.allowedValues.join(', ')}
			</div>
		</div>
	{/if}

	<MediaUploadSection
		id="entities-import-csv"
		sectionLabel=""
		title=""
		supportedFormats={['CSV']}
		files={selectedFile ? [{ name: selectedFile.name }] : []}
		fullWidth={true}
		showLinkMedia={false}
		onFilesDrop={handleFilesDrop}
		onLinkMedia={() => {}}
		infoTooltip=""
	>
		{#if selectedFile}
			<div class="d-flex align-items-center gap-2 p-2 border rounded">
				<span class="small">{selectedFile.name}</span>
				<button
					type="button"
					class="btn btn-outline-secondary btn-sm"
					onclick={() => onFileSelect(null)}>Remove file</button
				>
			</div>
		{/if}
	</MediaUploadSection>

	{#if parsing}
		<div class="alert alert-info mb-0" role="status">Checking CSV…</div>
	{:else if parseError}
		<div class="alert alert-danger mb-0" role="alert">
			<strong>CSV could not be imported.</strong>
			{parseError}
		</div>
	{:else if parseResult}
		<div
			class="alert alert-{!rowCount ? 'danger' : rowErrors.length ? 'warning' : 'success'} mb-0"
			role={rowCount ? 'status' : 'alert'}
		>
			{#if rowCount}
				<strong>{rowCount} {rowCount === 1 ? 'row' : 'rows'} ready to import.</strong>
			{:else}
				<strong>No rows can be imported.</strong>
			{/if}
			{#if rowErrors.length}
				<details class="mt-2" open={!rowCount}>
					<summary>{rowErrors.length} {rowErrors.length === 1 ? 'row' : 'rows'} skipped</summary>
					<ul class="mb-0 ps-3">
						{#each rowErrors as rowError (rowError)}
							<li>{rowError}</li>
						{/each}
					</ul>
				</details>
			{/if}
		</div>
	{/if}
</div>
