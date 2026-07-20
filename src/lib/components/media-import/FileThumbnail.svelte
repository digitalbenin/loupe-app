<script>
	import { onMount, onDestroy } from 'svelte';

	let { file } = $props();

	let url = $state(null);
	const type = $derived(file?.type ?? '');
	const isImage = $derived(type.startsWith('image/'));
	const isVideo = $derived(type.startsWith('video/'));
	const isAudio = $derived(type.startsWith('audio/'));

	onMount(() => {
		url = URL.createObjectURL(file);
	});

	onDestroy(() => {
		if (url) URL.revokeObjectURL(url);
	});
</script>

{#if url}
	{#if isImage}
		<img src={url} alt={file.name} class="w-100 h-100 object-fit-contain" />
	{:else if isVideo}
		<video src={url} class="w-100 h-100 object-fit-contain" preload="metadata"></video>
	{:else if isAudio}
		<div class="w-100 h-100 d-flex align-items-center justify-content-center bg-body-tertiary">
			<i class="bi bi-file-earmark-music text-body-secondary fs-4"></i>
		</div>
	{:else}
		<div class="w-100 h-100 d-flex align-items-center justify-content-center bg-body-tertiary">
			<i class="bi bi-file-earmark text-body-secondary fs-4"></i>
		</div>
	{/if}
{/if}
