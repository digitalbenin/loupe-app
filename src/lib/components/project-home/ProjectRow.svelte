<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { IconDotsVertical } from '@tabler/icons-svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';

	let { project, onDelete } = $props();
</script>

<div
	class="bg-white border border-secondary-subtle rounded-4 p-2 d-flex align-items-center justify-content-between"
>
	<div class="d-flex gap-3 align-items-center">
		<div class="d-flex flex-column gap-2" style="width: 295px;">
			<button
				class="h4 mb-0 fw-normal text-start border-0 bg-transparent p-0"
				style="font-feature-settings: 'lnum', 'pnum';"
				onclick={() => goto(resolve(`/projects/${project.id}`))}
			>
				{project.title}
			</button>
			<div class="d-flex gap-1 align-items-center">
				<p class="small text-body-secondary mb-0">
					Created on {new Date(project.createdAt).toLocaleDateString()}
				</p>
			</div>
		</div>
	</div>
	<div class="d-flex gap-4 align-items-center" style="width: 230px;">
		<div class="d-flex flex-column">
			<p class="fs-8 text-uppercase text-body-secondary mb-0" style="letter-spacing: 0.24px;">
				Objects
			</p>
			<p class="fs-2 mb-0">{project.objectsCount}</p>
		</div>
		<div class="d-flex flex-column">
			<p class="fs-8 text-uppercase text-body-secondary mb-0" style="letter-spacing: 0.24px;">
				Events
			</p>
			<p class="fs-2 mb-0">{project.eventsCount}</p>
		</div>
	</div>
	<BaseDropdownMenu
		triggerClass="btn btn-link p-0 text-secondary"
		contentProps={{ style: 'right: 0; left: auto; min-width: 150px;' }}
		side="bottom"
		align="end"
		sideOffset={4}
		alignOffset={0}
	>
		{#snippet trigger()}
			<IconDotsVertical size={16} />
		{/snippet}
		{#snippet children({ close })}
			<button
				class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
				onclick={() => {
					close();
					goto(resolve(`/projects/${project.id}`));
				}}
			>
				Open project
			</button>
			<div class="dropdown-divider my-1"></div>
			<button
				class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2 text-danger"
				onclick={() => {
					close();
					onDelete(project);
				}}
			>
				Delete
			</button>
		{/snippet}
	</BaseDropdownMenu>
</div>
