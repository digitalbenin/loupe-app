<script>
	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';

	let {
		id,
		existingUrls = [],
		files = [],
		onFilesSelected = () => {},
		onRemoveExisting = () => {},
		onRemoveFile = () => {}
	} = $props();

	function handleFilesChanged(event) {
		onFilesSelected(id, event.currentTarget.files);
	}
</script>

<div class="vstack gap-3">
	{#if existingUrls?.length || files?.length}
		<div class="d-flex flex-wrap gap-2 align-items-center">
			{#each existingUrls as assetUrl, index (`${assetUrl}-${index}`)}
				<div class="position-relative d-inline-block">
					<AssetViewer url={assetUrl} />
					<button
						type="button"
						class="btn btn-sm btn-danger position-absolute top-0 end-0 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
						style="width: 24px; height: 24px; transform: translate(30%, -30%); z-index: 10;"
						onclick={() => onRemoveExisting(id, index)}
						aria-label="Remove existing asset"
					>
						<i class="bi bi-x fs-6"></i>
					</button>
				</div>
			{/each}

			{#each files as file, index (`${file.name}-${file.lastModified}-${index}`)}
				<div class="position-relative d-inline-block">
					<AssetViewer {file} />
					<button
						type="button"
						class="btn btn-sm btn-danger position-absolute top-0 end-0 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
						style="width: 24px; height: 24px; transform: translate(30%, -30%); z-index: 10;"
						onclick={() => onRemoveFile(id, index)}
						aria-label="Remove newly selected asset"
					>
						<i class="bi bi-x fs-6"></i>
					</button>
				</div>
			{/each}
		</div>
	{/if}

	<input
		{id}
		class="form-control"
		type="file"
		accept="image/*,video/*,audio/*"
		multiple
		onchange={handleFilesChanged}
	/>
</div>