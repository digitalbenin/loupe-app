<script>
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		getMediaUrl,
		isImageMediaEntry,
		isRemoteMedia,
		getThumbnailAssetPath,
		readAssetIfExists,
		getMediaExtension
	} from '$lib/services/assets.js';

	let { object, projectId } = $props();

	let imageUrl = $state(null);
	let hasImage = $state(false);

	onMount(async () => {
		const media = Array.isArray(object.media) ? object.media : [];
		const firstAsset = media[0];
		const firstAssetUrl = getMediaUrl(firstAsset);

		if (!firstAssetUrl || !isImageMediaEntry(firstAsset)) {
			return;
		}

		if (isRemoteMedia(firstAsset)) {
			imageUrl = firstAssetUrl;
			hasImage = true;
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
		imageUrl = URL.createObjectURL(new Blob([assetBuffer], { type: mime }));
		hasImage = true;
	});

	onDestroy(() => {
		if (imageUrl?.startsWith('blob:')) {
			URL.revokeObjectURL(imageUrl);
		}
	});

	function handleClick() {
		goto(resolve(`/projects/${projectId}/objects/${object.id}`));
	}
</script>

<button
	type="button"
	class="card h-100 border-secondary-subtle text-start w-100 overflow-hidden"
	style="border-radius: 1rem;"
	onclick={handleClick}
>
	<div class="position-relative" style="min-height: 0;">
		{#if hasImage && imageUrl}
			<div class="w-100" style="aspect-ratio: 4 / 3; overflow: hidden;">
				<img src={imageUrl} alt={object.title} class="w-100 h-100" style="object-fit: cover;" />
			</div>
		{:else}
			<div
				class="w-100 d-flex align-items-center justify-content-center bg-secondary-subtle"
				style="aspect-ratio: 4 / 3;"
			>
				<i class="bi bi-image text-body-secondary opacity-25 fs-1"></i>
			</div>
		{/if}
	</div>
	<div class="card-body d-flex flex-column gap-1 p-2">
		<p class="mb-0 fw-semibold text-truncate small">{object.title}</p>
		{#if object.inventoryNumber}
			<p class="mb-0 text-body-secondary text-truncate small">{object.inventoryNumber}</p>
		{/if}
		{#if object.linkedEventsCount > 0}
			<p class="mb-0 text-body-secondary small">
				{object.linkedEventsCount} event{object.linkedEventsCount === 1 ? '' : 's'}
			</p>
		{/if}
	</div>
</button>
