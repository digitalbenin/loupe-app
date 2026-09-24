<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import ProjectCreateModal from '$lib/components/project-home/ProjectCreateModal.svelte';
	import ProjectDeleteDialog from '$lib/components/shared/ProjectDeleteDialog.svelte';
	import WelcomeMenu from '$lib/components/project-home/WelcomeMenu.svelte';
	import ProjectsList from '$lib/components/project-home/ProjectsList.svelte';
	import ProjectProgressCard from '$lib/components/project-home/ProjectProgressCard.svelte';
	import { deleteProject } from '$lib/api/entity-lifecycle.js';
	import { importProjectBackupFile } from '$lib/services/project-backup.js';
	import { createSampleProject } from '$lib/services/sample-project.js';
	import InfoBox from '$lib/components/project-home/InfoBox.svelte';
	import EmptySet from '$lib/components/project-home/EmptySet.svelte';
	import WelcomeCard from '$lib/components/project-home/WelcomeCard.svelte';
	import { IconNewSection, IconFileImport, IconSparkles, IconSchool } from '@tabler/icons-svelte';

	let { data } = $props();
	const projectImportInputId = 'project-import-file';

	let createModalOpen = $state(false);
	let deleteDialogOpen = $state(false);
	let projectPendingDelete = $state(null);
	let deleteConfirmation = $state('');
	let deleteError = $state('');
	let deletingProject = $state(false);
	let importError = $state('');
	let importingProject = $state(false);
	let importProgress = $state(null);
	let sampleError = $state('');
	let creatingSample = $state(false);
	let sampleProgress = $state(null);
	let sampleResult = $state(null);

	const sampleAvailable = $derived(Number(data.sampleSummary?.bundleImages ?? 0) > 0);
	const sampleDescription = $derived(
		sampleAvailable
			? `Explore the app with a ready-made example project: ${Number(data.sampleSummary.objects).toLocaleString()} objects with their events, actors and images.`
			: 'The sample project bundle is not part of this build.'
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
			await goto(resolve(`/projects/${importedProject.data.id}`));
		} catch (error) {
			importError = error instanceof Error ? error.message : String(error);
		} finally {
			importingProject = false;
		}
	}

	function openCreateModal() {
		createModalOpen = true;
	}

	async function handleCreateSampleProject() {
		if (creatingSample || importingProject || !sampleAvailable) {
			return;
		}

		sampleError = '';
		sampleResult = null;
		creatingSample = true;
		sampleProgress = { label: 'Loading sample project', detail: '', percent: 0 };

		try {
			const result = await createSampleProject({
				onProgress: (progress) => {
					sampleProgress = progress;
				}
			});

			// Stays on the projects list; the success alert links to the new project.
			sampleResult = result;
			await invalidateAll();
		} catch (error) {
			sampleError = error instanceof Error ? error.message : String(error);
		} finally {
			creatingSample = false;
			sampleProgress = null;
		}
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
						icon={IconSparkles}
						title="Use a sample project"
						description={sampleDescription}
						action={sampleAvailable ? handleCreateSampleProject : undefined}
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

	{#if sampleError}
		<div class="alert alert-danger mx-4 mb-0">{sampleError}</div>
	{/if}

	{#if importingProject && importProgress}
		<div class="mx-4">
			<ProjectProgressCard title="Importing project" progress={importProgress} />
		</div>
	{/if}

	{#if creatingSample && sampleProgress}
		<div class="mx-4">
			<ProjectProgressCard title="Creating sample project" progress={sampleProgress} />
		</div>
	{/if}
{:else}
	<!-- Navbar -->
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

			<div class="row g-4">
				<!-- Left sidebar -->
				<div class="col-12 col-lg-3">
					<WelcomeMenu
						onCreate={openCreateModal}
						onImport={openImportPicker}
						onSample={handleCreateSampleProject}
						{sampleAvailable}
					/>
				</div>

				<!-- Right area -->
				<div class="col-12 col-lg-9">
					<ProjectsList
						projects={data.projects}
						{importError}
						{importingProject}
						{importProgress}
						{projectImportInputId}
						onImportProject={handleImportProject}
						onDelete={openDeleteDialog}
						{sampleError}
						{sampleResult}
						{creatingSample}
						{sampleProgress}
					/>
				</div>
			</div>
		</div>
	</div>
{/if}

<ProjectCreateModal
	bind:isOpen={createModalOpen}
	onSuccess={(project) => goto(resolve(`/projects/${project.id}`))}
/>

<ProjectDeleteDialog
	bind:open={deleteDialogOpen}
	projectTitle={projectPendingDelete?.title ?? ''}
	bind:confirmation={deleteConfirmation}
	loading={deletingProject}
	error={deleteError}
	onConfirm={handleDeleteProject}
	onCancel={closeDeleteDialog}
/>
