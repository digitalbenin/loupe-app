<script>
	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import { getAssetDisplayName } from '$lib/services/assets.js';

	let {
		id,
		existingUrls = [],
		accept = 'image/*,video/*,audio/*',
		files = [],
		onFilesSelected = () => {},
		onRemoveExisting = () => {},
		onRemoveFile = () => {}
	} = $props();

	function handleFilesChanged(event) {
		onFilesSelected(id, event.currentTarget.files);
	}

	function openPicker() {
		document.getElementById(id)?.click();
	}

	function getDisplayName(value) {
		return getAssetDisplayName(value);
	}
</script>

<div class="vstack gap-3">
	{#if existingUrls?.length || files?.length}
		<div class="d-flex flex-wrap gap-2 align-items-start">
			{#each existingUrls as assetUrl, index (`${assetUrl}-${index}`)}
				<div
					class="position-relative d-inline-flex flex-column align-items-center"
					style="width: 100px;"
				>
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
					<div
						class="small text-body-secondary text-truncate text-center mt-1 w-100"
						title={getDisplayName(assetUrl)}
					>
						{getDisplayName(assetUrl)}
					</div>
				</div>
			{/each}

			{#each files as file, index (`${file.name}-${file.lastModified}-${index}`)}
				<div
					class="position-relative d-inline-flex flex-column align-items-center"
					style="width: 100px;"
				>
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
					<div
						class="small text-body-secondary text-truncate text-center mt-1 w-100"
						title={getDisplayName(file)}
					>
						{getDisplayName(file)}
					</div>
				</div>
			{/each}

			<button
				type="button"
				class="btn d-flex flex-column align-items-center justify-content-center text-body-secondary bg-white border border-2 border-secondary-subtle rounded"
				style="width: 100px; height: 100px; border-style: dashed !important;"
				onclick={openPicker}
				aria-label="Add assets"
			>
				<i class="bi bi-plus-lg fs-3"></i>
			</button>
		</div>
	{:else}
		<button
			type="button"
			class="btn d-flex flex-column align-items-center justify-content-center text-body-secondary bg-white border border-2 border-secondary-subtle rounded"
			style="width: 100px; height: 100px; border-style: dashed !important;"
			onclick={openPicker}
			aria-label="Add assets"
		>
			<i class="bi bi-plus-lg fs-3"></i>
		</button>
	{/if}

	<input {id} class="d-none" type="file" {accept} multiple onchange={handleFilesChanged} />
</div>
