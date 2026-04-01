<script>
	import { onDestroy, onMount } from 'svelte';
	import { getThumbnailAssetPath, readAssetIfExists } from '$lib/utils/assets.js';

	let { media = [], size = 40 } = $props();

	let previewUrl = $state(null);
	let isImage = $state(false);
	let isPdf = $state(false);

	function getIconClass() {
		if (isPdf) {
			return 'bi bi-file-earmark-pdf text-danger';
		}

		return 'bi bi-image text-body-secondary opacity-25';
	}

	function isImagePath(path) {
		return /\.(avif|png|jpe?g|gif|webp)$/i.test(String(path ?? ''));
	}

	onMount(async () => {
		const firstAsset = Array.isArray(media) ? media[0] : null;

		if (!firstAsset) {
			return;
		}

		if (/\.pdf$/i.test(firstAsset)) {
			isPdf = true;
			return;
		}

		if (!isImagePath(firstAsset)) {
			return;
		}

		const thumbnailPath = getThumbnailAssetPath(firstAsset);
		const thumbnailBuffer = thumbnailPath ? await readAssetIfExists(thumbnailPath) : null;
		const assetBuffer = thumbnailBuffer ?? (await readAssetIfExists(firstAsset));

		if (!assetBuffer) {
			return;
		}

		const extension = firstAsset.split('.').pop().toLowerCase();
		const mime = thumbnailBuffer
			? 'image/avif'
			: `image/${extension === 'jpg' ? 'jpeg' : extension}`;
		previewUrl = URL.createObjectURL(new Blob([assetBuffer], { type: mime }));
		isImage = true;
	});

	onDestroy(() => {
		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
		}
	});
</script>

{#if isImage && previewUrl}
	<img
		src={previewUrl}
		alt="Asset preview"
		class="rounded border object-fit-cover flex-shrink-0"
		style={`width: ${size}px; height: ${size}px;`}
	/>
{:else}
	<div
		class="d-flex align-items-center justify-content-center rounded border bg-body-tertiary text-body-tertiary-emphasis flex-shrink-0"
		style={`width: ${size}px; height: ${size}px;`}
	>
		<i class={getIconClass()} aria-hidden="true"></i>
	</div>
{/if}