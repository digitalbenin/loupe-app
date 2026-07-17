<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import ProjectDeleteDialog from '$lib/components/shared/ProjectDeleteDialog.svelte';
	import ProjectSideMenu from '$lib/components/shared/ProjectSideMenu.svelte';
	import { deleteProject } from '$lib/api/entity-lifecycle.js';
	import { downloadProjectBackup } from '$lib/services/project-backup.js';

	let { data, children } = $props();

	let deleteDialogOpen = $state(false);
	let deleteConfirmation = $state('');
	let deleteError = $state('');
	let deletingProject = $state(false);
	let mobileMenuOpen = $state(false);
	let exportingBackup = $state(false);
	let backupError = $state('');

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

		const result = await deleteProject(data.projectId);

		if (result.error) {
			deleteError = result.error;
		} else {
			deleteDialogOpen = false;
			await goto(resolve('/projects'));
		}
		deletingProject = false;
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
	{#if backupError}
		<div class="alert alert-danger mx-4 mt-3 mb-0">{backupError}</div>
	{/if}

	<div class="project-shell__body row g-0 align-items-stretch flex-grow-1">
		<div class="project-shell__sidebar-column col-md-12 col-xl-2 mt-0 ms-0 d-none d-md-flex">
			<ProjectSideMenu
				projectId={data.projectId}
				project={data.project}
				{exportingBackup}
				onEditProject={() => goto(resolve(`/projects/${data.projectId}/edit`))}
				onExportData={() => goto(resolve(`/projects/${data.projectId}/actions/export`))}
				onDownloadBackup={handleDownloadBackup}
				onDeleteProject={openDeleteDialog}
				onBackToProjects={() => goto(resolve('/projects'))}
			/>
		</div>

		<!-- Mobile header -->
		<div
			class="d-md-none bg-white border-bottom px-3 py-2 d-flex align-items-center justify-content-between"
		>
			<span class="fw-semibold small text-truncate">{data.project.title}</span>
			<BaseButton
				class="btn btn-sm btn-outline-secondary"
				icon="list"
				text="Menu"
				onClick={() => {
					mobileMenuOpen = true;
				}}
			/>
		</div>

		<main class="project-shell__main col-12 col-xl-10 px-4 pt-4 d-flex flex-column">
			{@render children()}
		</main>
	</div>
</div>

<BaseModal bind:isOpen={mobileMenuOpen} size="lg" dialogClass="modal-fullscreen-sm-down">
	{#snippet header()}
		<span>Navigation</span>
	{/snippet}

	{#snippet body()}
		<ProjectSideMenu
			projectId={data.projectId}
			project={data.project}
			variant="modal"
			onNavigate={closeMobileMenu}
			{exportingBackup}
			onEditProject={() => goto(resolve(`/projects/${data.projectId}/edit`))}
			onExportData={() => goto(resolve(`/projects/${data.projectId}/actions/export`))}
			onDownloadBackup={handleDownloadBackup}
			onDeleteProject={openDeleteDialog}
			onBackToProjects={() => goto(resolve('/projects'))}
		/>
	{/snippet}

	{#snippet actions()}{/snippet}
</BaseModal>

<ProjectDeleteDialog
	bind:open={deleteDialogOpen}
	projectTitle={data.project.title}
	bind:confirmation={deleteConfirmation}
	loading={deletingProject}
	error={deleteError}
	onConfirm={handleDeleteProject}
	onCancel={handleCloseDeleteDialog}
/>

<style>
	.project-shell {
		min-height: 100vh;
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
