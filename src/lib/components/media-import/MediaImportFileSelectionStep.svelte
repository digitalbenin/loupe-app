<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let {
		entityDefinition = null,
		entityError = '',
		entityRecordCount = 0,
		analyzeError = '',
		analyzing = false,
		selectedFiles = [],
		onFileChange = () => {},
		onAnalyze = () => {},
		onBack = () => {}
	} = $props();

	const entityLabel = $derived(entityDefinition?.label?.toLowerCase() ?? 'records');

	function openPicker(id) {
		document.getElementById(id)?.click();
	}

	function getEntityMatchDescription(entity) {
		if (entity === 'objects') {
			return 'Choose multiple files or an entire folder. Each asset is matched against objects using inventory numbers and CSV import media identifiers.';
		}

		if (entity === 'references') {
			return 'Choose multiple files or an entire folder. Each asset is matched against references using titles and CSV import media identifiers.';
		}

		return 'Choose multiple files or an entire folder to preview the matched media.';
	}
</script>

<div class="d-flex flex-column gap-3">
	<div>
		<h2 class="h4 mb-2">Select local assets for {entityLabel}</h2>
		<p class="mb-2 text-body-secondary">
			{getEntityMatchDescription(entityDefinition?.key)}
		</p>
		<p class="mb-0">Supported files: images, videos, audio, and PDFs.</p>
	</div>

	{#if entityError}
		<div class="alert alert-danger mb-0">{entityError}</div>
	{:else if entityRecordCount === 0}
		<div class="alert alert-warning mb-0">No {entityLabel} are available in this project.</div>
	{:else}
		<div class="row g-3 d-flex flex-row align-items-start">
			<div class="flex-shrink-1" style="width: fit-content;">
				<input
					id="media-import-files"
					class="d-none"
					type="file"
					accept="image/*,video/*,audio/*,application/pdf,.pdf"
					multiple
					onchange={onFileChange}
				/>
				<button
					type="button"
					class="btn btn-outline-primary btn-sm d-flex align-items-center justify-content-center gap-2"
					onclick={() => openPicker('media-import-files')}
				>
					<i class="bi bi-images"></i>
					<span>Select files</span>
				</button>
			</div>

			<div class="flex-shrink-1" style="width: fit-content;">
				<input
					id="media-import-folder"
					class="d-none"
					type="file"
					accept="image/*,video/*,audio/*,application/pdf,.pdf"
					multiple
					webkitdirectory
					directory
					onchange={onFileChange}
				/>
				<button
					type="button"
					class="btn btn-outline-primary btn-sm d-flex align-items-center justify-content-center gap-2"
					onclick={() => openPicker('media-import-folder')}
				>
					<i class="bi bi-folder2-open"></i>
					<span>Select folder</span>
				</button>
			</div>
		</div>

		{#if selectedFiles.length}
			<div class="border rounded border-secondary-subtle p-3 bg-body-tertiary">
				<p class="mb-1 fw-semibold">Current selection</p>
				<p class="mb-0 text-body-secondary">{selectedFiles.length} files selected.</p>
			</div>
		{/if}
	{/if}

	{#if analyzeError}
		<div class="alert alert-danger mb-0">{analyzeError}</div>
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
			icon="images"
			text={analyzing ? 'Analyzing assets...' : `Preview ${entityLabel}`}
			onClick={onAnalyze}
			disabled={analyzing || !!entityError || !entityRecordCount || selectedFiles.length === 0}
			loading={analyzing}
		/>
	</div>
</div>
