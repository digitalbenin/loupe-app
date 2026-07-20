<script>
	import { onDestroy, onMount } from 'svelte';
	import {
		getAssetDisplayName,
		getMediaExtension,
		getMediaUrl,
		getThumbnailAssetPath,
		isRemoteMedia,
		readAssetIfExists
	} from '$lib/services/assets.js';
	import ImagePreview from './ImagePreview.svelte';
	import VideoPreview from './VideoPreview.svelte';
	import AudioPreview from './AudioPreview.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';

	let { url, file = null, size = 100 } = $props();

	let objectUrl = $state(null);
	let previewObjectUrl = $state(null);
	let assetType = $state('');
	let loadFailed = $state(false);
	let isPdfModalOpen = $state(false);
	let assetUrl = $derived(getMediaUrl(url));
	let displayName = $derived(file?.name ?? getAssetDisplayName(url));

	function getAssetTypeFromFileName(name) {
		const ext = getMediaExtension(name);

		if (['png', 'jpg', 'jpeg', 'avif', 'gif', 'webp'].includes(ext)) {
			return { assetType: 'image', mime: `image/${ext === 'jpg' ? 'jpeg' : ext}` };
		}

		if (['mp4', 'webm', 'ogg', 'mov', 'm4v', 'avi'].includes(ext)) {
			return { assetType: 'video', mime: `video/${ext === 'mov' ? 'quicktime' : ext}` };
		}

		if (['mp3', 'wav', 'aac', 'flac'].includes(ext)) {
			return { assetType: 'audio', mime: `audio/${ext === 'mp3' ? 'mpeg' : ext}` };
		}

		if (ext === 'pdf') {
			return { assetType: 'pdf', mime: 'application/pdf' };
		}

		return { assetType: 'file', mime: 'application/octet-stream' };
	}

	onMount(async () => {
		if (file) {
			objectUrl = URL.createObjectURL(file);
			previewObjectUrl = objectUrl;
			const typedAsset = file.type ? getAssetTypeFromFileName(`${file.name}`) : null;
			const type = file.type.split('/')[0];
			assetType = ['image', 'video', 'audio'].includes(type)
				? type
				: (typedAsset?.assetType ?? 'file');
			return;
		}

		if (assetUrl && assetUrl.startsWith('blob:')) {
			objectUrl = assetUrl;
			previewObjectUrl = assetUrl;
			assetType = getAssetTypeFromFileName(assetUrl).assetType;
			return;
		}

		if (!assetUrl) {
			loadFailed = true;
			return;
		}

		if (isRemoteMedia(url)) {
			objectUrl = assetUrl;
			previewObjectUrl = assetUrl;
			assetType = getAssetTypeFromFileName(assetUrl).assetType;
			return;
		}

		const buffer = await readAssetIfExists(assetUrl);
		if (!buffer) {
			loadFailed = true;
			return;
		}

		const resolvedType = getAssetTypeFromFileName(assetUrl);
		assetType = resolvedType.assetType;

		objectUrl = URL.createObjectURL(new Blob([buffer], { type: resolvedType.mime }));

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
		if (objectUrl && !isRemoteMedia(url) && (!assetUrl || !String(assetUrl).startsWith('blob:'))) {
			URL.revokeObjectURL(objectUrl);
		}
	});
</script>

{#if objectUrl}
	{#if assetType === 'image'}
		<ImagePreview
			url={objectUrl}
			previewUrl={previewObjectUrl || objectUrl}
			titleSuffix={displayName}
			{size}
		/>
	{:else if assetType === 'video'}
		<VideoPreview url={objectUrl} titleSuffix={displayName} {size} />
	{:else if assetType === 'audio'}
		<AudioPreview url={objectUrl} titleSuffix={displayName} {size} />
	{:else if assetType === 'pdf'}
		<button
			type="button"
			class="btn btn-light p-0 border overflow-hidden rounded d-flex flex-column align-items-center justify-content-center gap-1"
			style="width: {size}px; height: {size}px;"
			onclick={() => {
				isPdfModalOpen = true;
			}}
		>
			<i class="bi bi-file-earmark-pdf text-danger" style="font-size: 2.5rem;"></i>
			<span class="small text-body-secondary">PDF</span>
		</button>

		<BaseModal bind:isOpen={isPdfModalOpen} size="xl" contentStyle="height: 85vh;">
			{#snippet header()}
				<span>{displayName ? `PDF Viewer - ${displayName}` : 'PDF Viewer'}</span>
			{/snippet}
			{#snippet body()}
				<iframe title="PDF preview" src={objectUrl} class="w-100 h-100 rounded border-0"></iframe>
			{/snippet}
			{#snippet actions()}{/snippet}
		</BaseModal>
	{:else}
		<div
			class="d-flex flex-column align-items-center justify-content-center bg-body-tertiary text-body-tertiary-emphasis rounded border overflow-hidden"
			style="width: {size}px; height: {size}px;"
		>
			<i class="bi bi-file-earmark"></i>
		</div>
	{/if}
{:else if loadFailed}
	<div
		class="d-flex align-items-center justify-content-center bg-body-tertiary text-body-tertiary-emphasis rounded border overflow-hidden"
		style="width: {size}px; height: {size}px;"
	>
		<i class="bi bi-image"></i>
	</div>
{:else}
	<div
		class="d-flex align-items-center justify-content-center bg-secondary bg-opacity-25 rounded border overflow-hidden"
		style="width: {size}px; height: {size}px;"
	>
		<div class="spinner-border spinner-border-sm text-secondary" role="status">
			<span class="visually-hidden">Loading...</span>
		</div>
	</div>
{/if}
