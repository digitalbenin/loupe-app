<script>
	import { dev } from '$app/environment';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import {
		IconLayoutDashboard,
		IconBox,
		IconCalendarEvent,
		IconUsersGroup,
		IconBooks,
		IconTableImport,
		IconPhotoUp,
		IconTableExport,
		IconDownload,
		IconArrowLeft,
		IconPencil,
		IconTrash,
		IconHelp,
		IconChevronDown,
		IconTimelineEventText
	} from '@tabler/icons-svelte';

	let {
		projectId,
		project,
		variant = 'sidebar',
		onNavigate = () => {},
		exportingBackup = false,
		onEditProject,
		onExportData,
		onDownloadBackup,
		onDeleteProject,
		onBackToProjects
	} = $props();

	const navItems = $derived([
		{
			key: 'overview',
			label: 'Overview',
			icon: IconLayoutDashboard,
			path: `/projects/${projectId}`
		},
		{ key: 'objects', label: 'Objects', icon: IconBox, path: `/projects/${projectId}/objects` },
		{
			key: 'events',
			label: 'Provenance events',
			icon: IconCalendarEvent,
			path: `/projects/${projectId}/events`
		},
		{ key: 'actors', label: 'Actors', icon: IconUsersGroup, path: `/projects/${projectId}/actors` },
		{
			key: 'references',
			label: 'Sources',
			icon: IconBooks,
			path: `/projects/${projectId}/references`
		},
		{
			key: 'timeline',
			label: 'Timeline view',
			icon: IconTimelineEventText,
			path: `/projects/${projectId}/timeline`
		}
	]);

	const actionItems = $derived([
		{
			key: 'import-data',
			label: 'Import data',
			icon: IconTableImport,
			path: `/projects/${projectId}/actions/entities`
		},
		{
			key: 'import-media',
			label: 'Import media',
			icon: IconPhotoUp,
			path: `/projects/${projectId}/actions/media`
		},
		{
			key: 'export-data',
			label: 'Export data',
			icon: IconTableExport,
			path: `/projects/${projectId}/actions/export`
		},
		{
			key: 'save-project',
			label: 'Save project file',
			icon: IconDownload,
			onClick: onDownloadBackup
		}
	]);

	const devActionItems = $derived(
		dev
			? [
					{
						key: 'seed',
						label: 'Seed provenance sample',
						icon: IconDownload,
						path: `/projects/${projectId}/actions/provenance-research-seed`
					}
				]
			: []
	);

	function isActive(path) {
		if (path === `/projects/${projectId}`) {
			return page.url.pathname === path;
		}
		return page.url.pathname === path || page.url.pathname.startsWith(path + '/');
	}
</script>

<aside
	class={`w-100 d-flex flex-column ${variant === 'modal' ? 'bg-transparent border-0 p-0' : 'project-shell__sidebar py-3 px-4 bg-white border-end border-secondary-subtle'}`}
>
	<div class="d-flex flex-column gap-3 flex-grow-1" style="overflow-y: auto; min-height: 0;">
		<!-- Logo + Project dropdown -->
		<div class="border-bottom border-secondary-subtle pb-3 d-flex flex-column gap-3">
			<div class="d-flex align-items-center gap-2">
				<div class="position-relative d-inline-flex" style="width: 35px; height: 35px;">
					<div class="position-absolute rounded-3" style="width: 35px; height: 35px;"></div>
					<img src="/loupe_logo.svg" alt="Loupe" />
				</div>
				<span class="h3 mb-0 fw-normal">Loupe</span>
			</div>

			<div class="bg-body-tertiary rounded-2 p-1">
				<BaseDropdownMenu
					triggerClass="btn btn-sm btn-link text-decoration-none w-100 d-flex align-items-center justify-content-between gap-2 text-body small"
				>
					{#snippet trigger()}
						<span class="text-truncate" style="color: #003326;">{project.title}</span>
						<IconChevronDown size={14} />
					{/snippet}
					{#snippet children({ close })}
						<button
							class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
							onclick={() => {
								close();
								onEditProject?.();
							}}
						>
							<IconPencil size={16} />
							Edit project
						</button>
						<button
							class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
							onclick={() => {
								close();
								onExportData?.();
							}}
						>
							<IconTableExport size={16} />
							Export data
						</button>
						<button
							class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
							disabled={exportingBackup}
							onclick={() => {
								close();
								onDownloadBackup?.();
							}}
						>
							<IconDownload size={16} />
							{exportingBackup ? 'Preparing data backup...' : 'Save project file'}
						</button>
						<div class="dropdown-divider my-1"></div>
						<button
							class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2 text-danger"
							onclick={() => {
								close();
								onDeleteProject?.();
							}}
						>
							<IconTrash size={16} />
							Delete project
						</button>
						<div class="dropdown-divider my-1"></div>
						<button
							class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
							onclick={() => {
								close();
								onBackToProjects?.();
							}}
						>
							<IconArrowLeft size={16} />
							Back to projects list
						</button>
					{/snippet}
				</BaseDropdownMenu>
			</div>
		</div>

		<!-- Navigation -->
		<div class="d-flex flex-column gap-2">
			{#each navItems as item (item.key)}
				<a
					href={resolve(item.path)}
					class={`d-flex align-items-center gap-2 text-decoration-none py-1 px-2 rounded-3 small ${isActive(item.path) ? 'bg-success-subtle border border-success-subtle text-body' : 'text-body'}`}
					onclick={onNavigate}
				>
					<item.icon size={20} stroke={0.9} />
					<span>{item.label}</span>
				</a>
			{/each}
		</div>

		<!-- Actions -->
		<div class="d-flex flex-column gap-2 mt-2">
			<p class="fs-8 text-uppercase text-body mb-0 fw-normal" style="letter-spacing: 0.24px;">
				Actions
			</p>
			{#each actionItems as item (item.key)}
				{#if item.path}
					<a
						href={resolve(item.path)}
						class={`d-flex align-items-center gap-2 text-decoration-none py-1 px-2 rounded-3 small ${isActive(item.path) ? 'bg-success-subtle border border-success-subtle text-body' : 'text-body'}`}
						onclick={onNavigate}
					>
						<item.icon size={20} stroke={0.9} />
						<span>{item.label}</span>
					</a>
				{:else}
					<button
						class={`d-flex align-items-center gap-2 text-decoration-none py-1 px-2 rounded-3 small border-0 bg-transparent w-100 text-start ${item.onClick ? 'cursor-pointer' : ''}`}
						onclick={() => {
							item.onClick?.();
							onNavigate();
						}}
					>
						<item.icon size={20} stroke={0.9} />
						<span>{item.label}</span>
					</button>
				{/if}
			{/each}
			{#each devActionItems as item (item.key)}
				<a
					href={resolve(item.path)}
					class={`d-flex align-items-center gap-2 text-decoration-none py-1 px-2 rounded-3 small ${isActive(item.path) ? 'bg-success-subtle border border-success-subtle text-body' : 'text-body'}`}
					onclick={onNavigate}
				>
					<item.icon size={20} stroke={0.9} />
					<span>{item.label}</span>
				</a>
			{/each}
		</div>
	</div>

	{#if variant !== 'modal'}
		<div class="pt-3 flex-shrink-0">
			<button
				class="btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-center gap-2 w-100"
			>
				<IconHelp size={14} />
				Help
			</button>
		</div>
	{/if}
</aside>

<style>
	.project-shell__sidebar {
		position: sticky;
		top: 0;
		height: 100vh;
		overflow: hidden;
	}
</style>
