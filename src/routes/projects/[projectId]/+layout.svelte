<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';

	let { data, children } = $props();

	const navEntities = getScopedEntities();

	const menuItems = [
		{
			label: 'Back to projects list',
			icon: 'arrow-left-circle',
			onClick: () => goto(resolve('/projects'))
		}
	];

	function isActiveEntity(entity) {
		return page.url.pathname.startsWith(`/projects/${data.projectId}/${entity}`);
	}

	function openEntity(entity) {
		goto(resolve(`/projects/${data.projectId}/${entity}`));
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
					{#each navEntities as entity (entity)}
						<BaseButton
							class={`btn btn-link text-decoration-none text-start text-black justify-content-start ${isActiveEntity(entity) ? 'bg-secondary-subtle' : 'bg-white'}`}
							icon={ENTITY_CONFIG[entity].icon}
							text={ENTITY_CONFIG[entity].label}
							onClick={() => openEntity(entity)}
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
