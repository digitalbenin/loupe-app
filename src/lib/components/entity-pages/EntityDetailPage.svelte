<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityEditForm from './EntityEditForm.svelte';
	import EntityPageHeader from './EntityPageHeader.svelte';
	import EntityRelations from './EntityRelations.svelte';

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
		<EntityRelations
			relations={data.relations}
			relationsError={data.relationsError}
			record={data.record}
			entity={data.entity}
			selectOptions={data.selectOptions}
			config={data.config}
			projectId={data.projectId}
		/>
	</div>
</section>
