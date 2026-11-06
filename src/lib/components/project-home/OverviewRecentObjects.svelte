<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import EmptySet from './EmptySet.svelte';
	import ObjectCard from './ObjectCard.svelte';

	let { projectId, recentObjects } = $props();

	const hasObjects = $derived(recentObjects.length > 0);
</script>

<div class="d-flex flex-column gap-2">
	<div class="d-flex align-items-center justify-content-between">
		<p class="mb-0">Recently edited objects</p>
		{#if hasObjects}
			<button
				type="button"
				class="btn btn-link btn-sm p-0 text-decoration-underline"
				onclick={() => goto(resolve(`/projects/${projectId}/objects`))}
			>
				View all objects
			</button>
		{/if}
	</div>

	{#if hasObjects}
		<div class="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3">
			{#each recentObjects as object (object.id)}
				<div class="col">
					<ObjectCard {object} {projectId} />
				</div>
			{/each}
		</div>
	{:else}
		<EmptySet message="No objects yet" />
	{/if}
</div>
