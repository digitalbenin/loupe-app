<script>
	import ActorDetailPage from '$lib/components/actors/ActorDetailPage.svelte';

	let { data } = $props();
</script>

<ActorDetailPage {data} />
