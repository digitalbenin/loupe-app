<script>
	import favicon from '$lib/assets/favicon.svg';

	import '../app.scss';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="min-vh-100 bg-body-tertiary">
	<div class="container-fluid">
		{@render children()}
	</div>
</div>
