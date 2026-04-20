<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import ProjectDeleteDialog from '$lib/components/entity-pages/ProjectDeleteDialog.svelte';
	import ProjectSideMenu from '$lib/components/entity-pages/ProjectSideMenu.svelte';
	import { deleteProjectRecord } from '$lib/entities/actions.js';
	import { downloadProjectBackup } from '$lib/utils/project-backup.js';

	let { data, children } = $props();

	let deleteDialogOpen = $state(false);
	let deleteConfirmation = $state('');
	let deleteError = $state('');
	let deletingProject = $state(false);
	let mobileMenuOpen = $state(false);
	let exportingBackup = $state(false);
	let backupError = $state('');

	const menuItems = $derived([
		{
			label: 'Edit project',
			icon: 'pencil-square',
			onClick: () => goto(resolve(`/projects/${data.projectId}/edit`))
		},
		{
			label: 'Export data',
			icon: 'download',
			onClick: () => goto(resolve(`/projects/${data.projectId}/actions/export`))
		},
		{
			type: 'separator'
		},
		{
			label: exportingBackup ? 'Preparing data backup...' : 'Download data backup',
			icon: 'download',
			disabled: exportingBackup,
			onClick: handleDownloadBackup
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
	]);

	async function handleDownloadBackup() {
		if (exportingBackup) {
			return;
		}

		backupError = '';
		exportingBackup = true;

		try {
			await downloadProjectBackup(data.projectId);
		} catch (error) {
			backupError = error instanceof Error ? error.message : String(error);
		} finally {
			exportingBackup = false;
		}
	}

	function openDeleteDialog() {
		backupError = '';
		deleteConfirmation = '';
		deleteError = '';
		deleteDialogOpen = true;
	}

	async function handleDeleteProject() {
		if (deleteConfirmation.trim() !== data.project.title || deletingProject) {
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

	function handleCloseDeleteDialog() {
		if (deletingProject) {
			return;
		}

		deleteDialogOpen = false;
		deleteConfirmation = '';
		deleteError = '';
	}

	function closeMobileMenu() {
		mobileMenuOpen = false;
	}

</script>

<div class="project-shell d-flex flex-column">
	<header class="project-shell__header bg-secondary px-3 border-bottom border-secondary-subtle mb-0">
		<div
			class="card-body d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 py-2"
		>
			<div class="d-flex align-items-center justify-content-between gap-2 w-100">
				<BaseDropdownMenu
					items={menuItems}
					triggerClass="btn btn-sm text-white dropdown-toggle d-flex align-items-center gap-2 border-0 bg-transparent"
				>
					{#snippet trigger()}
						<i class="bi bi-folder2-open"></i> {data.project.title}
					{/snippet}
				</BaseDropdownMenu>

				<BaseButton
					class="btn btn-sm btn-outline-light d-md-none"
					icon="list"
					text="Menu"
					onClick={() => {
						mobileMenuOpen = true;
					}}
				/>
			</div>
		</div>
	</header>

	{#if backupError}
		<div class="alert alert-danger mx-4 mt-3 mb-0">{backupError}</div>
	{/if}

	<div class="project-shell__body row g-0 align-items-stretch flex-grow-1">
		<div class="project-shell__sidebar-column col-md-12 col-xl-2 mt-0 ms-0 d-none d-md-flex">
			<ProjectSideMenu projectId={data.projectId} />
		</div>

		<main class="project-shell__main col-12 col-xl-9 px-4 py-4 mb-4">
			{@render children()}
		</main>
	</div>
</div>

<BaseModal bind:isOpen={mobileMenuOpen} size="lg" dialogClass="modal-fullscreen-sm-down">
	{#snippet header()}
		<span>Navigation</span>
	{/snippet}

	{#snippet body()}
		<ProjectSideMenu projectId={data.projectId} variant="modal" onNavigate={closeMobileMenu} />
	{/snippet}

	{#snippet actions()}{/snippet}
</BaseModal>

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

<ProjectDeleteDialog
	bind:open={deleteDialogOpen}
	projectTitle={data.project.title}
	bind:confirmation={deleteConfirmation}
	loading={deletingProject}
	error={deleteError}
	onConfirm={handleDeleteProject}
	onCancel={handleCloseDeleteDialog}
/>
