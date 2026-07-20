<script>
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	let { url, alt = '', titleSuffix = '', size = 100 } = $props();
	let isModalOpen = $state(false);
</script>

<button
	type="button"
	title="listen"
	class="btn btn-light p-0 border overflow-hidden rounded d-block position-relative group-btn"
	style="width: {size}px; height: {size}px; cursor: pointer;"
	onclick={(e) => {
		e.preventDefault();
		isModalOpen = true;
	}}
	onmouseenter={(e) => (e.currentTarget.querySelector('.overlay').style.opacity = '1')}
	onmouseleave={(e) => (e.currentTarget.querySelector('.overlay').style.opacity = '0')}
>
	<div class="w-100 h-100 d-flex align-items-center justify-content-center">
		<i class="bi bi-file-earmark-music text-secondary" style="font-size: 3rem;"></i>
	</div>
	<div
		class="overlay position-absolute top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center"
		style="transition: opacity 0.2s; opacity: 0; pointer-events: none;"
	>
		<i class="bi bi-play-circle text-white fs-2"></i>
	</div>
</button>

<BaseModal bind:isOpen={isModalOpen} size="md">
	{#snippet header()}
		<span>{titleSuffix ? `Audio Viewer - ${titleSuffix}` : 'Audio Viewer'}</span>
	{/snippet}
	{#snippet body()}
		<div
			class="d-flex flex-column align-items-center justify-content-center gap-4 py-5 w-100 rounded"
		>
			<i class="bi bi-music-note-beamed text-body-secondary" style="font-size: 6rem;"></i>
			<audio src={url} controls class="w-100 px-3"></audio>
		</div>
	{/snippet}
	{#snippet actions()}{/snippet}
</BaseModal>
