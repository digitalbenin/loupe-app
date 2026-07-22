<script>
	import { generateSampleCsv } from '$lib/services/object-import.js';
	import MediaUploadSection from '$lib/components/shared/MediaUploadSection.svelte';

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
	const entity = $derived(definition?.entity ?? '');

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
			onFileChange({ currentTarget: { files: [files[0]] } });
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
			</div>
		{/if}
	</MediaUploadSection>

	{#if parseError}
		<div class="alert alert-danger mb-0">{parseError}</div>
	{/if}
</div>
