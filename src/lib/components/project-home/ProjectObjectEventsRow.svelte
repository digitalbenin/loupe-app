<script>
	import { resolve } from '$app/paths';
	import EntityListMediaPreview from '$lib/components/entity-pages/EntityListMediaPreview.svelte';
	import ProjectEventTile from './ProjectEventTile.svelte';

	let { projectId, objectRow, isLast = false } = $props();

	const objectTitle = $derived(String(objectRow?.title ?? '').trim() || objectRow?.id || 'Untitled object');
	const collectionLabel = $derived(String(objectRow?.collection ?? '').trim());
	const linkedEvents = $derived(Array.isArray(objectRow?.linkedEvents) ? objectRow.linkedEvents : []);
</script>


<article class={`d-flex flex-column gap-3 py-3 ${isLast ? '' : 'border-bottom'}`}>
	<header class="d-flex align-items-start gap-3">
		<EntityListMediaPreview media={objectRow?.media ?? []} size={44} />
		<div class="d-flex flex-column gap-1 min-w-0">
			<a
				href={resolve(`/projects/${projectId}/objects/${objectRow.id}`)}
				class="fw-semibold text-decoration-none text-black text-break"
			>
				{objectTitle}
			</a>
			{#if collectionLabel}
				<div class="small text-body-secondary text-break">{collectionLabel}</div>
			{/if}
		</div>
	</header>

	{#if linkedEvents.length === 0}
		<p class="mb-0 small text-body-secondary">No linked events.</p>
	{:else}
		<div class="d-flex flex-wrap align-items-stretch gap-2 min-w-0">
			{#each linkedEvents as linkedEvent (`${objectRow.id}-${linkedEvent.id}`)}
				<ProjectEventTile
					{projectId}
					eventId={linkedEvent.eventId}
					eventType={linkedEvent.eventType}
					eventTitle={linkedEvent.eventTitle}
					eventDateEdtf={linkedEvent.eventDateEdtf}
				/>
			{/each}
		</div>
	{/if}
</article>
