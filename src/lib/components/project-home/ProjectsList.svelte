<script>
	import BaseSearch from '$lib/components/base/BaseSearch.svelte';
	import ProjectRow from './ProjectRow.svelte';

	let {
		projects,
		importError,
		importingProject,
		importProgress,
		importProgressPercent,
		projectImportInputId,
		onImportProject,
		onDelete
	} = $props();

	let searchQuery = $state('');
	let filteredProjects = $derived(
		searchQuery.trim()
			? projects.filter((p) => p.title.toLowerCase().includes(searchQuery.trim().toLowerCase()))
			: projects
	);
</script>

<div class="d-flex flex-column gap-3">
	<div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
		<p class="fs-8 text-uppercase mb-0 fw-normal text-body">Your projects</p>
		<BaseSearch bind:value={searchQuery} />
	</div>

	<input
		id={projectImportInputId}
		class="d-none"
		type="file"
		accept=".json,application/json"
		onchange={onImportProject}
	/>

	{#if importError}
		<div class="alert alert-danger mb-0">{importError}</div>
	{/if}

	{#if importingProject && importProgress}
		<section class="card border-secondary-subtle mb-0">
			<div class="card-body d-flex flex-column gap-2">
				<div class="d-flex justify-content-between gap-3 align-items-center flex-wrap">
					<div>
						<p class="mb-1 fw-semibold">Importing project</p>
						<p class="mb-0 text-body-secondary small">{importProgress.label}</p>
					</div>
					<div class="fw-semibold">{importProgressPercent}%</div>
				</div>
				<div
					class="progress"
					role="progressbar"
					aria-valuenow={importProgressPercent}
					aria-valuemin="0"
					aria-valuemax="100"
				>
					<div
						class="progress-bar progress-bar-striped progress-bar-animated"
						style={`width: ${importProgressPercent}%`}
					></div>
				</div>
				{#if importProgress.detail}
					<p class="mb-0 small text-body-secondary">{importProgress.detail}</p>
				{/if}
			</div>
		</section>
	{/if}

	<div class="d-flex flex-column gap-2">
		{#each filteredProjects as project (project.id)}
			<ProjectRow {project} {onDelete} />
		{:else}
			<div class="text-body-secondary small">No projects match your search.</div>
		{/each}
	</div>
</div>
