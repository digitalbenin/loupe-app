<script>
	import ActorDetailPage from '$lib/components/entity-pages/ActorDetailPage.svelte';

	let { data } = $props();
</script>

<ActorDetailPage {data} />
