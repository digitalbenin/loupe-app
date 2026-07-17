<script>
	import EntityDetailHeader from '$lib/components/shared/EntityDetailHeader.svelte';
	import EntityEditForm from '$lib/components/shared/EntityEditForm.svelte';

	let { data, extraSections, headerActions } = $props();

	const title = $derived(
		data.entity === 'events'
			? String(data.record[data.config.titleField] ?? '').trim() || 'untitled'
			: data.record[data.config.titleField] || data.record.id
	);
</script>

<svelte:head>
	<title>{data.config.singular}</title>
</svelte:head>

<EntityDetailHeader
	entityKey={data.entity}
	entityLabel={data.config.singular}
	{title}
	{headerActions}
/>

<section class="row g-3 mb-4">
	<div class="col-12">
		<EntityEditForm
			record={data.record}
			config={data.config}
			entity={data.entity}
			selectOptions={data.selectOptions}
			projectId={data.projectId}
		/>
	</div>

	{#if extraSections}
		<div class="col-12">
			{@render extraSections()}
		</div>
	{/if}
</section>
