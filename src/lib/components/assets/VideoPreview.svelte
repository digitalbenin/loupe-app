<script>
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	let { url, alt = '', titleSuffix = '', size = 100 } = $props();
	let isModalOpen = $state(false);
</script>

<button
	type="button"
	title="view"
	class="btn p-0 border overflow-hidden rounded position-relative d-block group-btn"
	style="width: {size}px; height: {size}px; background: #000; cursor: pointer;"
	onclick={(e) => {
		e.preventDefault();
		isModalOpen = true;
	}}
	onmouseenter={(e) => (e.currentTarget.querySelector('.overlay').style.opacity = '1')}
	onmouseleave={(e) => (e.currentTarget.querySelector('.overlay').style.opacity = '0')}
>
	<video src={url} class="w-100 h-100 object-fit-cover" muted playsinline></video>
	<div
		class="overlay position-absolute top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center"
		style="transition: opacity 0.2s; opacity: 0; pointer-events: none;"
	>
		<i class="bi bi-play-circle text-white fs-2"></i>
	</div>
</button>

<BaseModal bind:isOpen={isModalOpen} size="xl" contentStyle="height: 85vh;">
	{#snippet header()}
		<span>{titleSuffix ? `Video Viewer - ${titleSuffix}` : 'Video Viewer'}</span>
	{/snippet}
	{#snippet body()}
		<div class="d-flex justify-content-center align-items-center w-100 h-100 bg-black rounded">
			<!-- svelte-ignore a11y_media_has_caption -->
			<video src={url} controls class="w-100 h-100 object-fit-contain"></video>
		</div>
	{/snippet}
	{#snippet actions()}{/snippet}
</BaseModal>
