<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>Projects</title>
</svelte:head>

<section
	class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 m-4 mt-0 pt-4"
>
	<div class="d-flex flex-column gap-2">
		<h1 class="mb-0">Projects</h1>
		<p class="mb-0 text-body-secondary">Choose a project to enter its provenance workspace.</p>
	</div>
	<BaseButton
		class="btn btn-sm btn-primary"
		icon="plus-circle"
		text="Create project"
		onClick={() => goto(resolve('/projects/create'))}
	/>
</section>

{#if data.projectsError}
	<div class="alert alert-danger">{data.projectsError}</div>
{:else if data.projects.length === 0}
	<section class="card border-secondary-subtle">
		<div class="card-body d-flex flex-column gap-3 align-items-start">
			<h2 class="h4 mb-0">No projects yet.</h2>
			<p class="mb-0 text-body-secondary">
				Create the first project to start organizing objects, actors, events and references.
			</p>
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="plus-circle"
				text="Create project"
				onClick={() => goto(resolve('/projects/create'))}
			/>
		</div>
	</section>
{:else}
	<section class="row g-3 p-4">
		{#each data.projects as project (project.id)}
			<div class="col-12 col-lg-3">
				<article class="card h-100 border-secondary-subtle">
					<div class="card-body d-flex flex-column gap-3">
						<div class="d-flex justify-content-between align-items-start gap-3">
							<div class="d-flex flex-column gap-2">
								<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">Project</p>
								<h2 class="h4 mb-0">{project.title}</h2>
							</div>
						</div>
						<p class="mb-0 text-body-secondary">{project.description || 'No description yet.'}</p>
						<div class="d-flex flex-row justify-content-between gap-2 mt-auto">
							<p class="mb-0 text-body">
								Updated at {new Date(project.updatedAt).toLocaleDateString()}
							</p>
							<BaseButton
								class="btn btn-sm btn-outline-secondary"
								icon="arrow-right-circle"
								text="Open project"
								onClick={() => goto(resolve(`/projects/${project.id}`))}
							/>
						</div>
					</div>
				</article>
			</div>
		{/each}
	</section>
{/if}
