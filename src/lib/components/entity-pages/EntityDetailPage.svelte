<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityEditForm from './EntityEditForm.svelte';
	import EntityRelations from './EntityRelations.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.config.singular}</title>
</svelte:head>

<section
	class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3"
>
	<div class="d-flex flex-column gap-2">
		<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">{data.config.singular}</p>
		<h1 class="mb-0 d-inline-flex align-items-center gap-2 fs-2 fw-bold">
			<span
				class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center p-3 lh-1"
			>
				<i class={`bi bi-${data.config.icon}`}></i>
			</span>
			{data.record[data.config.titleField] ?? data.record.id}
		</h1>
	</div>
	<div class="d-flex gap-2">
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			icon="arrow-left"
			text="Back to list"
			onClick={() => goto(resolve(`/projects/${data.projectId}/${data.entity}`))}
		/>
	</div>
</section>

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
