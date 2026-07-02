<script>
	import EntityDetailPage from '$lib/components/shared/EntityDetailPage.svelte';
	import LinkedEventsSection from '$lib/components/shared/LinkedEventsSection.svelte';

	let { data } = $props();
</script>

<EntityDetailPage {data}>
	{#snippet extraSections()}
		<LinkedEventsSection
			entityType="objects"
			linkedEvents={data.linkedData?.linkedEvents ?? []}
			linkedDataError={data.linkedDataError}
			sourceId={data.record.id}
			projectId={data.projectId}
			selectOptions={data.selectOptions}
		/>
	{/snippet}
</EntityDetailPage>
