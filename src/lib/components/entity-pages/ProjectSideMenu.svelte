<script>
	import { dev } from '$app/environment';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';

	let { projectId, variant = 'sidebar', onNavigate = () => {} } = $props();

	const navEntities = getScopedEntities();
	const actionItems = $derived([
		{
			key: 'entities',
			label: 'Import entities',
			icon: 'boxes',
			path: `/projects/${projectId}/actions/entities`
		},
		{
			key: 'media',
			label: 'Import media',
			icon: 'images',
			path: `/projects/${projectId}/actions/media`
		},
		...(dev
			? [
					{
						key: 'provenance-research-seed',
						label: 'Seed provenance sample',
						icon: 'database-add',
						path: `/projects/${projectId}/actions/provenance-research-seed`
					}
				]
			: []),
		{
			key: 'export',
			label: 'Export',
			icon: 'download',
			path: `/projects/${projectId}/actions/export`
		}
	]);

	function isActiveEntity(entity) {
		return page.url.pathname.startsWith(`/projects/${projectId}/${entity}`);
	}

	function isActiveAction(path) {
		return page.url.pathname.startsWith(path);
	}

	function isProjectHome() {
		return page.url.pathname === `/projects/${projectId}`;
	}
</script>

<aside class={`project-shell__sidebar w-100 ${variant === 'modal' ? 'bg-transparent border-0 p-0' : 'py-3 ps-3 bg-white border-end border-secondary-subtle'}`}>
	<nav class={`d-flex flex-column gap-2 ${variant === 'modal' ? '' : 'card-body me-3'}`} data-sveltekit-preload-data="hover">
		<a
			href={resolve(`/projects/${projectId}`)}
			class={`btn btn-link text-decoration-none text-start text-black justify-content-start d-flex gap-2 align-items-center ${isProjectHome() ? 'bg-secondary-subtle' : 'bg-white'}`}
			onclick={onNavigate}
		>
			<i class="bi bi-house"></i>
			<span>Project Home</span>
		</a>
		<div class="border-top border-secondary-subtle my-1"></div>
		<p class="mb-1 text-uppercase small fw-semibold text-body-secondary">Entities</p>
		{#each navEntities as entity (entity)}
			<a
				href={resolve(`/projects/${projectId}/${entity}`)}
				class={`btn btn-link text-decoration-none text-start text-black justify-content-start d-flex gap-2 align-items-center ${isActiveEntity(entity) ? 'bg-secondary-subtle' : 'bg-white'}`}
				onclick={onNavigate}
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
				onclick={onNavigate}
			>
				<i class={`bi bi-${item.icon}`}></i>
				<span>{item.label}</span>
			</a>
		{/each}
	</nav>
</aside>

<style>
	.project-shell__sidebar {
		min-height: 100%;
	}

	@media (min-width: 1200px) {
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