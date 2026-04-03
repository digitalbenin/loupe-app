<script>
	import EventDetailPage from '$lib/components/entity-pages/EventDetailPage.svelte';

	let { data } = $props();
</script>

<EventDetailPage {data} />
