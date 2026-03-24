<script>
	import { onDestroy, onMount } from 'svelte';
	import { getThumbnailAssetPath, readAssetIfExists } from '$lib/utils/assets.js';
	import ImagePreview from './ImagePreview.svelte';
	import VideoPreview from './VideoPreview.svelte';
	import AudioPreview from './AudioPreview.svelte';

	let { url, file = null } = $props();

	let objectUrl = $state(null);
	let previewObjectUrl = $state(null);
	let assetType = $state('');
	let loadFailed = $state(false);

	onMount(async () => {
		if (file) {
			objectUrl = URL.createObjectURL(file);
			previewObjectUrl = objectUrl;
			const type = file.type.split('/')[0];
			assetType = ['image', 'video', 'audio'].includes(type) ? type : 'image';
			return;
		}

		if (url && url.startsWith('blob:')) {
			objectUrl = url;
			previewObjectUrl = url;
			assetType = 'image';
			return;
		}

		if (!url) {
			loadFailed = true;
			return;
		}

		const buffer = await readAssetIfExists(url);
		if (!buffer) {
			loadFailed = true;
			return;
		}

		const ext = url.split('.').pop().toLowerCase();
		let mime = 'application/octet-stream';

		if (['png', 'jpg', 'jpeg', 'avif', 'gif', 'webp'].includes(ext)) {
			assetType = 'image';
			mime = `image/${ext === 'jpg' ? 'jpeg' : ext}`;
		} else if (['mp4', 'webm', 'ogg', 'mov', 'm4v', 'avi'].includes(ext)) {
			assetType = 'video';
			mime = `video/${ext === 'mov' ? 'quicktime' : ext}`;
		} else if (['mp3', 'wav', 'aac', 'ogg', 'flac'].includes(ext)) {
			assetType = 'audio';
			mime = `audio/${ext === 'mp3' ? 'mpeg' : ext}`;
		} else {
			assetType = 'image';
			mime = 'image/avif';
		}

		objectUrl = URL.createObjectURL(new Blob([buffer], { type: mime }));

		if (assetType === 'image') {
			const thumbnailPath = getThumbnailAssetPath(url);
			const thumbnailBuffer = thumbnailPath ? await readAssetIfExists(thumbnailPath) : null;
			previewObjectUrl = thumbnailBuffer
				? URL.createObjectURL(new Blob([thumbnailBuffer], { type: 'image/avif' }))
				: objectUrl;
		} else {
			previewObjectUrl = objectUrl;
		}
	});

	onDestroy(() => {
		if (previewObjectUrl && previewObjectUrl !== objectUrl) {
			URL.revokeObjectURL(previewObjectUrl);
		}
		if (objectUrl && (!url || !String(url).startsWith('blob:'))) {
			URL.revokeObjectURL(objectUrl);
		}
	});
</script>

{#if objectUrl}
	{#if assetType === 'image'}
		<ImagePreview url={objectUrl} previewUrl={previewObjectUrl || objectUrl} />
	{:else if assetType === 'video'}
		<VideoPreview url={objectUrl} />
	{:else if assetType === 'audio'}
		<AudioPreview url={objectUrl} />
	{/if}
{:else if loadFailed}
	<div
		class="d-flex align-items-center justify-content-center bg-body-tertiary text-body-tertiary-emphasis rounded border overflow-hidden"
		style="width: 100px; height: 100px;"
	>
		<i class="bi bi-image"></i>
	</div>
{:else}
	<div
		class="d-flex align-items-center justify-content-center bg-secondary bg-opacity-25 rounded border overflow-hidden"
		style="width: 100px; height: 100px;"
	>
		<div class="spinner-border spinner-border-sm text-secondary" role="status">
			<span class="visually-hidden">Loading...</span>
		</div>
	</div>
{/if}
