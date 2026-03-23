<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';

	let { data } = $props();

	const scopedEntities = getScopedEntities();
</script>

<svelte:head>
	<title>{data.project.title}</title>
</svelte:head>

<section class="d-flex flex-column gap-2 mb-4">
	<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">Project</p>
	<h1 class="mb-0">{data.project.title}</h1>
	<p class="mb-0 text-body-secondary">{data.project.description || 'No description yet.'}</p>
</section>

{#if data.summaryError}
	<div class="alert alert-danger">{data.summaryError}</div>
{/if}

<section class="row g-3">
	{#each scopedEntities as entity (entity)}
		<div class="col-12 col-md-6">
			<article class="card h-100 border-secondary-subtle">
				<div class="card-body d-flex flex-column gap-3">
					<div class="d-flex align-items-center gap-2">
						<span
							class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center p-3 lh-1"
						>
							<i class={`bi bi-${ENTITY_CONFIG[entity].icon}`}></i>
						</span>
						<div>
							<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">
								{ENTITY_CONFIG[entity].label}
							</p>
							<strong class="fs-3">{data.summary[entity] ?? 0}</strong>
						</div>
					</div>
					<div class="d-flex flex-wrap gap-2 mt-auto">
						<BaseButton
							class="btn btn-sm btn-outline-secondary"
							icon="arrow-right-circle"
							text="Open"
							onClick={() => goto(resolve(`/projects/${data.projectId}/${entity}`))}
						/>
						<BaseButton
							class="btn btn-sm btn-primary"
							icon="plus-circle"
							text="Create"
							onClick={() => goto(resolve(`/projects/${data.projectId}/${entity}/create`))}
						/>
					</div>
				</div>
			</article>
		</div>
	{/each}
</section>
