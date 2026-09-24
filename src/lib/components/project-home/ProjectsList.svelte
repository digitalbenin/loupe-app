<script>
	import BaseSearch from '$lib/components/base/BaseSearch.svelte';
	import ProjectProgressCard from './ProjectProgressCard.svelte';
	import ProjectRow from './ProjectRow.svelte';

	let {
		projects,
		importError,
		importingProject,
		importProgress,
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
		<ProjectProgressCard title="Importing project" progress={importProgress} />
	{/if}

	<div class="d-flex flex-column gap-2">
		{#each filteredProjects as project (project.id)}
			<ProjectRow {project} {onDelete} />
		{:else}
			<div class="text-body-secondary small">No projects match your search.</div>
		{/each}
	</div>
</div>
