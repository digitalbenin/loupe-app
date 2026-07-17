<script>
	import ActorCreatePage from '$lib/components/actors/ActorCreatePage.svelte';

	let { data } = $props();
</script>

<ActorCreatePage {data} />
