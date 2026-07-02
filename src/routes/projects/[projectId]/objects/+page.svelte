<script>
	import EntityListPage from '$lib/components/shared/EntityListPage.svelte';

	let { data } = $props();
</script>

<EntityListPage {data} />
