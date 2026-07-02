<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityEditForm from '$lib/components/shared/EntityEditForm.svelte';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';

	let { data, extraSections } = $props();
</script>

<svelte:head>
	<title>{data.config.singular}</title>
</svelte:head>

<EntityPageHeader
	title={data.entity === 'events'
		? String(data.record[data.config.titleField] ?? '').trim() || 'untitled'
		: data.record[data.config.titleField] || data.record.id}
	icon={data.config.icon}
>
	{#snippet pretitle()}
		<BaseButton
			class="btn btn-sm btn-link px-0 py-0 text-body-secondary text-decoration-none text-uppercase small fw-semibold"
			icon="arrow-left"
			text="Back"
			onClick={() => goto(resolve(`/projects/${data.projectId}/${data.entity}`))}
		/>
	{/snippet}
</EntityPageHeader>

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
