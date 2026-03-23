<script>
	import EntityListPage from '$lib/components/entity-pages/EntityListPage.svelte';

	let { data } = $props();
</script>

<EntityListPage {data} />
