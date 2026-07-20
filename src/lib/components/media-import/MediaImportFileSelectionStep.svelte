<script>
	import { IconPhoto, IconFolder } from '@tabler/icons-svelte';

	let {
		entityDefinition = null,
		entityError = '',
		entityRecordCount = 0,
		analyzeError = '',
		selectedFiles = [],
		analyzing = false,
		onFileChange = () => {}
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

<div class="bg-white rounded-2 p-4 d-flex flex-column gap-4">
	<div class="d-flex flex-column gap-1">
		<h3 class="h3 mb-0">
			Select local assets for {entityLabel}
		</h3>
		<div class="text-body-secondary">
			<p class="mb-1">{getEntityMatchDescription(entityDefinition?.key)}</p>
			<p class="mb-0">Supported files: images, videos, audio, and PDFs.</p>
		</div>
	</div>

	{#if entityError}
		<div class="alert alert-danger mb-0">{entityError}</div>
	{:else if entityRecordCount === 0}
		<div class="alert alert-warning mb-0">No {entityLabel} are available in this project.</div>
	{:else}
		<div class="d-flex gap-2 flex-wrap">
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
				class="d-flex gap-2 align-items-center rounded-4 border btn btn-secondary"
				style="cursor: pointer;"
				onclick={() => openPicker('media-import-files')}
			>
				<IconPhoto size={32} stroke={1.5} />
				<span class="fw-normal">Select files</span>
			</button>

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
				class="d-flex gap-2 align-items-center rounded-4 btn btn-secondary"
				style="cursor: pointer;"
				onclick={() => openPicker('media-import-folder')}
			>
				<IconFolder size={32} stroke={1.5} />
				<span class="fw-normal">Select folder</span>
			</button>
		</div>

		{#if selectedFiles.length}
			<div
				class="border rounded border-secondary-subtle p-3 bg-body-tertiary d-flex flex-column gap-2"
			>
				<div class="d-flex align-items-center gap-2">
					{#if analyzing}
						<span
							class="spinner-border spinner-border-sm text-secondary"
							role="status"
							aria-hidden="true"
						></span>
						<p class="mb-0 fw-semibold">Matching files...</p>
					{:else}
						<p class="mb-1 fw-semibold">Current selection</p>
					{/if}
				</div>
				{#if !analyzing}
					<p class="mb-0 text-body-secondary">{selectedFiles.length} files selected.</p>
				{/if}
			</div>
		{/if}
	{/if}

	{#if analyzeError}
		<div class="alert alert-danger mb-0">{analyzeError}</div>
	{/if}
</div>
