<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import ProjectSideMenu from '$lib/components/entity-pages/ProjectSideMenu.svelte';
	import { deleteProjectRecord } from '$lib/entities/actions.js';

	let { data, children } = $props();

	let deleteDialogOpen = $state(false);
	let deleteConfirmation = $state('');
	let deleteError = $state('');
	let deletingProject = $state(false);

	const projectDeleteEnabled = $derived(
		deleteConfirmation.trim() === data.project.title && !deletingProject
	);

	const menuItems = [
		{
			label: 'Edit project',
			icon: 'pencil-square',
			onClick: () => goto(resolve(`/projects/${data.projectId}/edit`))
		},
		{
			type: 'separator'
		},
		{
			label: 'Delete project',
			icon: 'trash3',
			onClick: openDeleteDialog
		},
		{
			type: 'separator'
		},
		{
			label: 'Back to projects list',
			icon: 'arrow-left-circle',
			onClick: () => goto(resolve('/projects'))
		}
	];

	function openDeleteDialog() {
		deleteConfirmation = '';
		deleteError = '';
		deleteDialogOpen = true;
	}

	async function handleDeleteProject() {
		if (!projectDeleteEnabled) {
			return;
		}

		deleteError = '';
		deletingProject = true;

		try {
			await deleteProjectRecord(data.projectId);
			deleteDialogOpen = false;
			await goto(resolve('/projects'));
		} catch (error) {
			deleteError = error instanceof Error ? error.message : String(error);
		} finally {
			deletingProject = false;
		}
	}

</script>

<div class="project-shell d-flex flex-column">
	<header class="project-shell__header bg-secondary px-3 border-bottom border-secondary-subtle mb-0">
		<div
			class="card-body d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 py-2"
		>
			<BaseDropdownMenu
				items={menuItems}
				triggerClass="btn btn-sm text-white dropdown-toggle d-flex align-items-center gap-2 border-0 bg-transparent"
			>
				{#snippet trigger()}
					<i class="bi bi-folder2-open"></i> {data.project.title}
				{/snippet}
			</BaseDropdownMenu>
		</div>
	</header>

	<div class="project-shell__body row g-0 align-items-stretch flex-grow-1">
		<div class="project-shell__sidebar-column col-12 col-xl-2 mt-0 ms-0 d-flex">
			<ProjectSideMenu projectId={data.projectId} />
		</div>

		<main class="project-shell__main col-12 col-xl-9 px-4 py-4 mb-4">
			{@render children()}
		</main>
	</div>
</div>

<style>
	.project-shell {
		min-height: 100vh;
	}

	.project-shell__header {
		flex: 0 0 auto;
	}

	.project-shell__main {
		min-width: 0;
	}

	@media (min-width: 1200px) {
		.project-shell__sidebar-column {
			align-self: stretch;
		}
	}
</style>

<BaseAlertDialog bind:open={deleteDialogOpen}>
	{#snippet title()}
		Delete project
	{/snippet}

	{#snippet description()}
		This removes the project, all related entities and relations, and every stored asset.
	{/snippet}

	<div class="d-flex flex-column gap-3">
		<p class="mb-0 text-body-secondary">
			Type <strong>{data.project.title}</strong> to confirm permanent deletion.
		</p>

		<div>
			<label class="form-label fw-semibold" for="project-delete-confirmation">Project title</label>
			<BaseInput
				id="project-delete-confirmation"
				bind:value={deleteConfirmation}
				placeholder={data.project.title}
				customClass="w-100"
			/>
		</div>

		{#if deleteError}
			<div class="alert alert-danger mb-0">{deleteError}</div>
		{/if}
	</div>

	{#snippet footer()}
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			text="Cancel"
			onClick={() => {
				deleteDialogOpen = false;
			}}
		/>
		<BaseButton
			class="btn btn-sm btn-danger"
			icon="trash3"
			text={deletingProject ? 'Deleting...' : 'Delete project'}
			onClick={handleDeleteProject}
			disabled={!projectDeleteEnabled}
			loading={deletingProject}
		/>
	{/snippet}
</BaseAlertDialog>
