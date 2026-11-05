<script>
	import { onDestroy, onMount } from 'svelte';
	import {
		getMediaExtension,
		getMediaUrl,
		getThumbnailAssetPath,
		isImageMediaEntry,
		isPdfMediaEntry,
		isRemoteMedia,
		readAssetIfExists
	} from '$lib/services/assets.js';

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

	onMount(async () => {
		const firstAsset = Array.isArray(media) ? media[0] : null;
		const firstAssetUrl = getMediaUrl(firstAsset);

		if (!firstAssetUrl) {
			return;
		}

		if (isPdfMediaEntry(firstAsset)) {
			isPdf = true;
			return;
		}

		if (!isImageMediaEntry(firstAsset)) {
			return;
		}

		if (isRemoteMedia(firstAsset)) {
			previewUrl = firstAssetUrl;
			isImage = true;
			return;
		}

		const thumbnailPath = getThumbnailAssetPath(firstAsset);
		const thumbnailBuffer = thumbnailPath ? await readAssetIfExists(thumbnailPath) : null;
		const assetBuffer = thumbnailBuffer ?? (await readAssetIfExists(firstAssetUrl));

		if (!assetBuffer) {
			return;
		}

		const extension = getMediaExtension(firstAsset);
		const mime = thumbnailBuffer
			? 'image/avif'
			: `image/${extension === 'jpg' ? 'jpeg' : extension}`;
		previewUrl = URL.createObjectURL(new Blob([assetBuffer], { type: mime }));
		isImage = true;
	});

	onDestroy(() => {
		if (previewUrl?.startsWith('blob:')) {
			URL.revokeObjectURL(previewUrl);
		}
	});
</script>

{#if isImage && previewUrl}
	<img
		src={previewUrl}
		alt="Asset preview"
		class="rounded border object-fit-cover flex-shrink-0 bg-light"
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
