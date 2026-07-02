<script>
	import EventDetailPage from '$lib/components/events/EventDetailPage.svelte';

	let { data } = $props();
</script>

<EventDetailPage {data} />
