<script>
	import OpenSeadragon from 'openseadragon';
	import BaseModal from '$lib/components/base/BaseModal.svelte';

	let { url, previewUrl = url, alt = '', titleSuffix = '' } = $props();
	let isModalOpen = $state(false);
	let viewerFailed = $state(false);

	let viewer;

	function isRemoteUrl(value) {
		return /^https?:\/\//i.test(String(value ?? ''));
	}

	function destroyViewer() {
		if (!viewer) {
			return;
		}

		viewer.destroy();
		viewer = null;
	}

	function attachViewer(node) {
		viewerFailed = false;
		destroyViewer();

		viewer = OpenSeadragon({
			element: node,
			showNavigationControl: true,
			crossOriginPolicy: isRemoteUrl(url) ? 'Anonymous' : false,
			ajaxWithCredentials: false,
			// Typically you point prefixUrl to an assets folder that contains osd controls.
			// For now we will rely on OpenSeadragon defaults or font icons if missing.
			tileSources: {
				type: 'image',
				url: url
			}
		});

		viewer.addHandler('open-failed', () => {
			viewerFailed = true;
			destroyViewer();
		});

		return {
			destroy() {
				destroyViewer();
			}
		};
	}
</script>

<button
	type="button"
	class="btn p-0 border overflow-hidden rounded position-relative d-block group-btn"
	style="width: 100px; height: 100px; cursor: pointer;"
	onclick={(e) => {
		e.preventDefault();
		isModalOpen = true;
	}}
	onmouseenter={(e) => (e.currentTarget.querySelector('.overlay').style.opacity = '1')}
	onmouseleave={(e) => (e.currentTarget.querySelector('.overlay').style.opacity = '0')}
>
	<img src={previewUrl} {alt} class="w-100 h-100 object-fit-cover" />
	<div
		class="overlay position-absolute top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center"
		style="transition: opacity 0.2s; opacity: 0; pointer-events: none;"
	>
		<i class="bi bi-zoom-in text-white fs-4"></i>
	</div>
</button>

<BaseModal bind:isOpen={isModalOpen} size="xl" contentStyle="height: 85vh;">
	{#snippet header()}
		<span>{titleSuffix ? `Image Viewer - ${titleSuffix}` : 'Image Viewer'}</span>
	{/snippet}
	{#snippet body()}
		{#if viewerFailed}
			<div class="w-100 h-100 d-flex align-items-center justify-content-center bg-black rounded overflow-auto">
				<img src={url} {alt} class="img-fluid" style="max-height: 100%;" />
			</div>
		{:else}
			<div
				{@attach attachViewer}
				class="w-100 h-100 rounded"
				style="min-height: 50vh; background: #000;"
			></div>
		{/if}
	{/snippet}
	{#snippet actions()}{/snippet}
</BaseModal>
