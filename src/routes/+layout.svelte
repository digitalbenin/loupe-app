<script>
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import favicon from '$lib/assets/favicon.svg';
	import { subscribeToStorageReset } from '$lib/utils/reset-sync.js';

	import '../app.scss';

	let { children } = $props();

	onMount(() => {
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
