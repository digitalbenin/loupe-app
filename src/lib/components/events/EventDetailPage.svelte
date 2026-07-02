<script>
	import EntityDetailPage from '$lib/components/shared/EntityDetailPage.svelte';
	import LinkedObjectsSection from '$lib/components/events/LinkedObjectsSection.svelte';

	let { data } = $props();
</script>

<EntityDetailPage {data}>
	{#snippet extraSections()}
		<div class="row g-3">
			<div class="col-12">
				<LinkedObjectsSection
					linkedObjects={data.linkedData?.linkedObjects ?? []}
					linkedDataError={data.linkedDataError}
					eventId={data.record.id}
					projectId={data.projectId}
					selectOptions={data.selectOptions}
				/>
			</div>
		</div>
	{/snippet}
</EntityDetailPage>
