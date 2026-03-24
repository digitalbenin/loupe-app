<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityEditForm from './EntityEditForm.svelte';
	import EntityPageHeader from './EntityPageHeader.svelte';
	import LinkedActorsSection from './LinkedActorsSection.svelte';
	import LinkedEventsSection from './LinkedEventsSection.svelte';
	import LinkedObjectsSection from './LinkedObjectsSection.svelte';
	import LinkedReferencesSection from './LinkedReferencesSection.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.config.singular}</title>
</svelte:head>

<EntityPageHeader
	eyebrow={data.config.singular}
	title={data.record[data.config.titleField] ?? data.record.id}
	icon={data.config.icon}
>
	{#snippet actions()}
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			icon="arrow-left"
			text="Back to list"
			onClick={() => goto(resolve(`/projects/${data.projectId}/${data.entity}`))}
		/>
	{/snippet}
</EntityPageHeader>

<section class="row g-3">
	<div class="col-12">
		<EntityEditForm
			record={data.record}
			config={data.config}
			entity={data.entity}
			selectOptions={data.selectOptions}
			projectId={data.projectId}
		/>
	</div>

	<div class="col-12">
		{#if data.entity === 'objects'}
			<LinkedEventsSection
				entityType="objects"
				linkedEvents={data.linkedData?.linkedEvents ?? []}
				linkedDataError={data.linkedDataError}
				sourceId={data.record.id}
				projectId={data.projectId}
				selectOptions={data.selectOptions}
			/>
		{:else if data.entity === 'actors'}
			<LinkedEventsSection
				entityType="actors"
				linkedEvents={data.linkedData?.linkedEvents ?? []}
				linkedDataError={data.linkedDataError}
				sourceId={data.record.id}
				projectId={data.projectId}
				selectOptions={data.selectOptions}
			/>
		{:else if data.entity === 'references'}
			<LinkedEventsSection
				entityType="references"
				linkedEvents={data.linkedData?.linkedEvents ?? []}
				linkedDataError={data.linkedDataError}
				sourceId={data.record.id}
				projectId={data.projectId}
				selectOptions={data.selectOptions}
			/>
		{:else if data.entity === 'events'}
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
		{/if}
	</div>
</section>
