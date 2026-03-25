<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';
	import { deleteProjectRecord } from '$lib/entities/actions.js';

	let { data, children } = $props();

	const navEntities = getScopedEntities();
	const actionItems = $derived([
		{
			key: 'entities',
			label: 'Import objects',
			icon: 'boxes',
			path: `/projects/${data.projectId}/actions/entities`
		},
		{
			key: 'media',
			label: 'Import media',
			icon: 'images',
			path: `/projects/${data.projectId}/actions/media`
		}
	]);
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

	function isActiveEntity(entity) {
		return page.url.pathname.startsWith(`/projects/${data.projectId}/${entity}`);
	}

	function isActiveAction(path) {
		return page.url.pathname.startsWith(path);
	}

	function isProjectHome() {
		return page.url.pathname === `/projects/${data.projectId}`;
	}

</script>

<div class="project-shell d-flex flex-column">
	<header class="project-shell__header bg-secondary px-3 border-bottom border-secondary-subtle mb-0">
		<div
			class="card-body d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 py-3"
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
			<aside class="project-shell__sidebar py-3 ps-3 bg-white border-end border-secondary-subtle w-100">
				<nav class="card-body d-flex flex-column gap-2" data-sveltekit-preload-data="hover">
					<a
						href={resolve(`/projects/${data.projectId}`)}
						class={`btn btn-link text-decoration-none text-start text-black justify-content-start d-flex gap-2 align-items-center ${isProjectHome() ? 'bg-secondary-subtle' : 'bg-white'}`}
					>
						<i class="bi bi-house"></i>
						<span>Project Home</span>
					</a>
					<div class="border-top border-secondary-subtle my-1"></div>
					<p class="mb-1 text-uppercase small fw-semibold text-body-secondary">Entities</p>
					{#each navEntities as entity (entity)}
						<a
							href={resolve(`/projects/${data.projectId}/${entity}`)}
							class={`btn btn-link text-decoration-none text-start text-black justify-content-start d-flex gap-2 align-items-center ${isActiveEntity(entity) ? 'bg-secondary-subtle' : 'bg-white'}`}
						>
							<i class={`bi bi-${ENTITY_CONFIG[entity].icon}`}></i>
							<span>{ENTITY_CONFIG[entity].label}</span>
						</a>
					{/each}

					<div class="border-top border-secondary-subtle my-2"></div>
					<p class="mb-1 text-uppercase small fw-semibold text-body-secondary">Actions</p>
					{#each actionItems as item (item.key)}
						<a
							href={resolve(item.path)}
							class={`btn btn-link text-decoration-none text-start text-black justify-content-start d-flex gap-2 align-items-center ${isActiveAction(item.path) ? 'bg-secondary-subtle' : 'bg-white'}`}
						>
							<i class={`bi bi-${item.icon}`}></i>
							<span>{item.label}</span>
						</a>
					{/each}
				</nav>
			</aside>
		</div>

		<main class="project-shell__main col-12 col-xl-8 px-3 py-4 mb-4">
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

	.project-shell__sidebar {
		min-height: 100%;
	}

	@media (min-width: 1200px) {
		.project-shell__sidebar-column {
			align-self: stretch;
		}

		.project-shell__sidebar {
			position: sticky;
			top: 0;
			height: 100vh;
			overflow-y: auto;
			overflow-x: hidden;
		}
	}

	@media (max-width: 1199.98px) {
		.project-shell__sidebar {
			height: auto;
			overflow: visible;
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
