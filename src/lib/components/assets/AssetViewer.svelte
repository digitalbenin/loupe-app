<script>
	import { onMount, onDestroy } from 'svelte';
	import { readAsset } from '$lib/utils/assets.js';
	import ImagePreview from './ImagePreview.svelte';
	import VideoPreview from './VideoPreview.svelte';
	import AudioPreview from './AudioPreview.svelte';

	let { url, file = null } = $props();

	let objectUrl = $state(null);
	let assetType = $state('');

	onMount(async () => {
		try {
			if (file) {
				objectUrl = URL.createObjectURL(file);
				const type = file.type.split('/')[0];
				assetType = ['image', 'video', 'audio'].includes(type) ? type : 'image';
				return;
			}
			if (url && url.startsWith('blob:')) {
				objectUrl = url;
				assetType = 'image';
				return;
			}
			const buffer = await readAsset(url);
			let ext = url.split('.').pop().toLowerCase();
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

			const blob = new Blob([buffer], { type: mime });
			objectUrl = URL.createObjectURL(blob);
		} catch (e) {
			console.error(`Failed to load asset ${url} from OPFS`, e);
		}
	});

	onDestroy(() => {
		if (objectUrl) {
			URL.revokeObjectURL(objectUrl);
		}
	});
</script>

{#if objectUrl}
	{#if assetType === 'image'}
		<ImagePreview url={objectUrl} />
	{:else if assetType === 'video'}
		<VideoPreview url={objectUrl} />
	{:else if assetType === 'audio'}
		<AudioPreview url={objectUrl} />
	{/if}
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
