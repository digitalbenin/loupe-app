<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import ProjectDeleteDialog from '$lib/components/shared/ProjectDeleteDialog.svelte';
	import { createEntity, deleteProject } from '$lib/api/entity-lifecycle.js';
	import { getEntityConfig } from '$lib/config/entities.js';
	import { validateEntityForm } from '$lib/entities/validation.js';
	import { importProjectBackupFile } from '$lib/services/project-backup.js';
	import InfoBox from '$lib/components/project-home/InfoBox.svelte';
	import EmptySet from '$lib/components/project-home/EmptySet.svelte';
	import WelcomeCard from '$lib/components/project-home/WelcomeCard.svelte';
	import { IconNewSection, IconFileImport, IconDownload, IconSchool } from '@tabler/icons-svelte';

	let { data } = $props();
	const projectConfig = getEntityConfig('projects');
	const projectImportInputId = 'project-import-file';

	let createModalOpen = $state(false);
	let formState = $state({
		title: '',
		description: ''
	});
	let validationState = $derived.by(() => validateEntityForm('projects', formState, projectConfig));
	let hasValidationErrors = $derived(validationState.hasErrors);
	let saving = $state(false);
	let submitError = $state('');
	let deleteDialogOpen = $state(false);
	let projectPendingDelete = $state(null);
	let deleteConfirmation = $state('');
	let deleteError = $state('');
	let deletingProject = $state(false);
	let importError = $state('');
	let importingProject = $state(false);
	let importProgress = $state(null);
	let importProgressPercent = $derived(
		Math.max(0, Math.min(100, Math.round(Number(importProgress?.percent ?? 0))))
	);

	function openImportPicker() {
		if (importingProject) {
			return;
		}

		importError = '';
		document.getElementById(projectImportInputId)?.click();
	}

	async function handleImportProject(event) {
		const input = event.currentTarget;
		const file = input.files?.[0] ?? null;

		input.value = '';

		if (!file || importingProject) {
			return;
		}

		importError = '';
		importingProject = true;
		importProgress = {
			phase: 'starting',
			label: 'Starting import',
			detail: file.name,
			percent: 0
		};

		try {
			const importedProject = await importProjectBackupFile(file, {
				onProgress: (progress) => {
					importProgress = progress;
				}
			});
			await invalidateAll();
			await goto(resolve(`/projects/${importedProject.id}`));
		} catch (error) {
			importError = error instanceof Error ? error.message : String(error);
		} finally {
			importingProject = false;
		}
	}

	function openCreateModal() {
		createModalOpen = true;
		submitError = '';
	}

	function closeCreateModal() {
		if (saving) {
			return;
		}

		createModalOpen = false;
		submitError = '';
		formState.title = '';
		formState.description = '';
	}

	function openDeleteDialog(project) {
		projectPendingDelete = project;
		deleteDialogOpen = true;
		deleteConfirmation = '';
		deleteError = '';
	}

	function closeDeleteDialog() {
		if (deletingProject) {
			return;
		}

		resetDeleteDialog();
	}

	function resetDeleteDialog() {
		deleteDialogOpen = false;
		projectPendingDelete = null;
		deleteConfirmation = '';
		deleteError = '';
	}

	async function handleDeleteProject() {
		if (
			!projectPendingDelete ||
			deleteConfirmation.trim() !== projectPendingDelete.title ||
			deletingProject
		) {
			return;
		}

		deleteError = '';
		deletingProject = true;

		const result = await deleteProject(projectPendingDelete.id);

		if (result.error) {
			deleteError = result.error;
		} else {
			resetDeleteDialog();
			await invalidateAll();
		}
		deletingProject = false;
	}

	async function submitForm(event) {
		event.preventDefault();
		if (hasValidationErrors || saving) {
			return;
		}

		submitError = '';
		saving = true;

		try {
			const result = await createEntity('projects', formState);

			if (result.error) {
				submitError = result.error;
			} else {
				closeCreateModal();
				await goto(resolve(`/projects/${result.data.id}`));
			}
		} catch (error) {
			submitError = error instanceof Error ? error.message : String(error);
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Projects</title>
</svelte:head>

{#if data.projectsError}
	<div class="alert alert-danger mx-4 mt-4">{data.projectsError}</div>
{:else if data.projects.length === 0}
	<!-- Welcome Navbar -->
	<nav class="bg-white border-bottom py-2 px-4">
		<div class="d-flex align-items-center gap-2">
			<img
				src="/loupe_logo.svg"
				alt="Loupe"
				width="42"
				height="42"
				class="rounded-2 flex-shrink-0"
			/>
			<span class="h3 mb-0 fw-normal">Loupe</span>
		</div>
	</nav>

	<!-- Welcome Content -->
	<div class="px-4 py-5">
		<div class="d-flex flex-column gap-5">
			<InfoBox>
				<p class="mb-2">
					To keep Loupe as light and sustainable as possible, the project and
					<strong class="fw-semibold">the data are stored in your browser memory</strong>. This
					means that you don't need an account and that the project can be opened only from this
					browser on this device.
				</p>
				<p class="mb-0">
					<strong class="fw-semibold">NOTE</strong>: if you delete browsing data of the browser, all
					the data and the projects will be deleted. You can always export the project and keep a
					copy wherever you like and import it from any device/browser.
				</p>
			</InfoBox>

			<!-- Start from here -->
			<section class="d-flex flex-column gap-4">
				<p class="fs-8 text-uppercase mb-0 fw-normal text-body">Start from here</p>
				<div class="row g-3">
					<WelcomeCard
						icon={IconNewSection}
						title="Create a new project"
						description="Start from scratch with a blank workspace."
						action={openCreateModal}
					/>
					<WelcomeCard
						icon={IconFileImport}
						title="Import a project"
						description="Reopen an Okpan project file exported from this or another device."
						action={openImportPicker}
					/>
					<WelcomeCard
						icon={IconDownload}
						title="Download a sample project"
						description="Explore Okpan with a ready-made example project, preloaded with data."
						action="/import-samples/provenance_research_update.json"
					/>
					<WelcomeCard
						icon={IconSchool}
						title="Tutorials"
						description="Step-by-step guides to help you get the most out of Okpan. Opens in your browser."
					/>
				</div>
			</section>

			<!-- Your projects -->
			<section class="d-flex flex-column gap-3">
				<p class="fs-8 text-uppercase mb-0 fw-normal text-body">Your projects</p>
				<EmptySet />
			</section>
		</div>
	</div>

	<input
		id={projectImportInputId}
		class="d-none"
		type="file"
		accept=".json,application/json"
		onchange={handleImportProject}
	/>

	{#if importError}
		<div class="alert alert-danger mx-4 mb-0">{importError}</div>
	{/if}

	{#if importingProject && importProgress}
		<section class="card border-secondary-subtle mx-4 mb-0">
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
{:else}
	<section
		class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 m-4 mt-0 pt-4"
	>
		<div class="d-flex flex-column gap-2">
			<h1 class="mb-0">Projects</h1>
			<p class="mb-0 text-body-secondary">Choose a project to enter its provenance workspace.</p>
		</div>
		<div class="d-flex flex-wrap gap-2">
			<BaseButton
				class="btn btn-sm btn-outline-secondary"
				icon="file-earmark-arrow-up"
				text={importingProject ? 'Importing project...' : 'Import project'}
				onClick={openImportPicker}
				disabled={importingProject}
				loading={importingProject}
			/>
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="plus-circle"
				text="Create project"
				onClick={openCreateModal}
			/>
		</div>
	</section>

	<input
		id={projectImportInputId}
		class="d-none"
		type="file"
		accept=".json,application/json"
		onchange={handleImportProject}
	/>

	{#if importError}
		<div class="alert alert-danger mx-4 mb-0">{importError}</div>
	{/if}

	{#if importingProject && importProgress}
		<section class="card border-secondary-subtle mx-4 mb-0">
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

	<section class="row g-3 p-4">
		{#each data.projects as project (project.id)}
			<div class="col-12 col-lg-3">
				<article class="card h-100 border-secondary-subtle">
					<div class="card-body d-flex flex-column gap-3">
						<div class="d-flex justify-content-between align-items-start gap-3">
							<div class="d-flex flex-column gap-2">
								<h2 class="h4 mb-0">{project.title}</h2>
								<p class="mb-0 small text-body-secondary">
									Updated at {new Date(project.updatedAt).toLocaleDateString()}
								</p>
							</div>
						</div>
						<p class="mb-0 text-body-secondary">{project.description || 'No description yet.'}</p>
						<div class="d-flex flex-row justify-content-between gap-2 mt-auto align-items-center">
							<div class="d-flex gap-2">
								<BaseButton
									class="btn btn-sm btn-outline-danger"
									icon="trash3"
									text="Delete"
									onClick={() => openDeleteDialog(project)}
								/>
								<BaseButton
									class="btn btn-sm btn-outline-secondary"
									icon="arrow-right-circle"
									text="Open project"
									onClick={() => goto(resolve(`/projects/${project.id}`))}
								/>
							</div>
						</div>
					</div>
				</article>
			</div>
		{/each}
	</section>
{/if}

<BaseModal bind:isOpen={createModalOpen} size="lg">
	{#snippet header()}
		Create Project
	{/snippet}

	{#snippet body()}
		<form id="create-project-form" class="d-flex flex-column gap-3" onsubmit={submitForm}>
			{#if submitError}
				<div class="alert alert-danger mb-0">{submitError}</div>
			{/if}

			<div>
				<label class="form-label fw-semibold" for="project-title">Title *</label>
				<BaseInput
					id="project-title"
					bind:value={formState.title}
					required={true}
					customClass="w-100"
				/>
				{#if validationState.fieldErrors.title}
					<div class="small text-danger mt-1">{validationState.fieldErrors.title}</div>
				{/if}
			</div>

			<div>
				<BaseTextArea
					id="project-description"
					bind:value={formState.description}
					label="Description"
					rows={4}
				/>
			</div>
		</form>
	{/snippet}

	{#snippet actions()}
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			text="Cancel"
			onClick={closeCreateModal}
			disabled={saving}
		/>
		<BaseButton
			class="btn btn-sm btn-primary"
			icon="floppy"
			text={saving ? 'Saving...' : 'Create project'}
			type="submit"
			form="create-project-form"
			disabled={saving || hasValidationErrors}
			loading={saving}
		/>
	{/snippet}
</BaseModal>

<ProjectDeleteDialog
	bind:open={deleteDialogOpen}
	projectTitle={projectPendingDelete?.title ?? ''}
	bind:confirmation={deleteConfirmation}
	loading={deletingProject}
	error={deleteError}
	onConfirm={handleDeleteProject}
	onCancel={closeDeleteDialog}
/>
