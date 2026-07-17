<script>
	import EventCreatePage from '$lib/components/events/EventCreatePage.svelte';

	let { data } = $props();
</script>

<EventCreatePage {data} />
