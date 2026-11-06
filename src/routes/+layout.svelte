<script>
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import favicon from '$lib/assets/favicon.svg';
	import { subscribeToStorageReset } from '$lib/reset-sync.js';

	import '../app.scss';

	let { children } = $props();

	function dismissAppLoader() {
		const loader = document.getElementById('app-loader');

		if (!loader) {
			return;
		}

		loader.classList.add('is-hidden');

		const removeLoader = () => loader.remove();
		loader.addEventListener('transitionend', removeLoader, { once: true });
		setTimeout(removeLoader, 500);
	}

	onMount(() => {
		// Keep the boot loader up until this first screen has actually painted.
		requestAnimationFrame(() => requestAnimationFrame(dismissAppLoader));

		return subscribeToStorageReset(() => {
			window.location.assign(resolve('/projects'));
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="min-vh-100 bg-body-tertiary">
	<div class="container-fluid p-0">
		{@render children()}
	</div>
</div>
