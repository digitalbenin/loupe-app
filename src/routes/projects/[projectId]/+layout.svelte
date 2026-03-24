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
			label: 'Import Objects',
			icon: 'boxes',
			path: `/projects/${data.projectId}/actions/entities`
		},
		{
			key: 'media',
			label: 'Import Media',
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

	function openEntity(entity) {
		goto(resolve(`/projects/${data.projectId}/${entity}`));
	}

	function isActiveAction(path) {
		return page.url.pathname.startsWith(path);
	}

	function openProjectPath(path) {
		goto(resolve(path));
	}
</script>

<div class="d-flex flex-column gap-3">
	<header class="bg-secondary px-3 border-bottom border-secondary-subtle mb-0">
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

	<div class="row g-3 align-items-start">
		<div class="col-12 col-xl-2 mt-0 ms-0">
			<aside class="py-3 ps-3 bg-white border-end border-secondary-subtle min-h-100">
				<div class="card-body d-flex flex-column gap-2">
					<p class="mb-1 text-uppercase small fw-semibold text-body-secondary">Entities</p>
					{#each navEntities as entity (entity)}
						<BaseButton
							class={`btn btn-link text-decoration-none text-start text-black justify-content-start ${isActiveEntity(entity) ? 'bg-secondary-subtle' : 'bg-white'}`}
							icon={ENTITY_CONFIG[entity].icon}
							text={ENTITY_CONFIG[entity].label}
							onClick={() => openEntity(entity)}
						/>
					{/each}

					<div class="border-top border-secondary-subtle my-2"></div>
					<p class="mb-1 text-uppercase small fw-semibold text-body-secondary">Actions</p>
					{#each actionItems as item (item.key)}
						<BaseButton
							class={`btn btn-link text-decoration-none text-start text-black justify-content-start ${isActiveAction(item.path) ? 'bg-secondary-subtle' : 'bg-white'}`}
							icon={item.icon}
							text={item.label}
							onClick={() => openProjectPath(item.path)}
						/>
					{/each}
				</div>
			</aside>
		</div>

		<main class="col-12 col-xl-9 px-3 py-2">
			{@render children()}
		</main>
	</div>
</div>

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
