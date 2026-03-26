<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import ProjectDeleteDialog from '$lib/components/entity-pages/ProjectDeleteDialog.svelte';
	import { getEntityConfig } from '$lib/config/entities.js';
	import { createEntityRecord, deleteProjectRecord } from '$lib/entities/actions.js';
	import { validateEntityForm } from '$lib/entities/validation.js';

	let { data } = $props();
	const projectConfig = getEntityConfig('projects');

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

		try {
			await deleteProjectRecord(projectPendingDelete.id);
			resetDeleteDialog();
			await invalidateAll();
		} catch (error) {
			deleteError = error instanceof Error ? error.message : String(error);
		} finally {
			deletingProject = false;
		}
	}

	async function submitForm(event) {
		event.preventDefault();
		if (hasValidationErrors || saving) {
			return;
		}

		submitError = '';
		saving = true;

		try {
			const record = await createEntityRecord('projects', formState);
			closeCreateModal();
			await goto(resolve(`/projects/${record.id}`));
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
		onClick={openCreateModal}
	/>
</section>

{#if data.projectsError}
	<div class="alert alert-danger">{data.projectsError}</div>
{:else if data.projects.length === 0}
	<section class="card border-secondary-subtle m-4">
		<div class="card-body d-flex flex-column gap-3 align-items-start">
			<h2 class="h4 mb-0">No projects yet.</h2>
			<p class="mb-0 text-body-secondary">
				Create the first project to start organizing objects, actors, events and references.
			</p>
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="plus-circle"
				text="Create project"
				onClick={openCreateModal}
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
