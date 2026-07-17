<script>
	import EntityDetailHeader from '$lib/components/shared/EntityDetailHeader.svelte';
	import EntityEditForm from '$lib/components/shared/EntityEditForm.svelte';

	let { data, extraSections, headerActions, rightMenu, content, stickyFooter } = $props();

	const title = $derived(
		data.entity === 'events'
			? String(data.record[data.config.titleField] ?? '').trim() || 'untitled'
			: data.record[data.config.titleField] || data.record.id
	);
</script>

<svelte:head>
	<title>{data.config.singular}</title>
</svelte:head>

<div class="flex-grow-1">
	<EntityDetailHeader
		entityKey={data.entity}
		entityLabel={data.config.singular}
		{title}
		{headerActions}
	/>

	<div class="row g-0">
		<div class="col">
			{#if content}
				{@render content()}
			{:else}
				<section class="p-4">
					<EntityEditForm
						record={data.record}
						config={data.config}
						entity={data.entity}
						selectOptions={data.selectOptions}
						projectId={data.projectId}
						showSaveButton={!stickyFooter}
					/>
					{#if extraSections}
						<div class="mt-3">
							{@render extraSections()}
						</div>
					{/if}
				</section>
			{/if}
		</div>
		{#if rightMenu}
			<div class="col-auto">
				{@render rightMenu()}
			</div>
		{/if}
	</div>
</div>

{#if stickyFooter}
	{@render stickyFooter()}
{/if}
