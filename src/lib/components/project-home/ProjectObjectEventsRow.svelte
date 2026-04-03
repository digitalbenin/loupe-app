<script>
	import { resolve } from '$app/paths';
	import ProjectEventTile from './ProjectEventTile.svelte';

	let { projectId, objectRow, isLast = false } = $props();

	const objectTitle = $derived(String(objectRow?.title ?? '').trim() || objectRow?.id || 'Untitled object');
	const collectionLabel = $derived(String(objectRow?.collection ?? '').trim());
	const linkedEvents = $derived(Array.isArray(objectRow?.linkedEvents) ? objectRow.linkedEvents : []);
</script>

<article class={`d-flex flex-column gap-3 py-3 ${isLast ? '' : 'border-bottom'}`}>
	<header class="d-flex flex-column gap-1">
		<div class="d-flex align-items-center gap-2 flex-wrap">
			<a
				href={resolve(`/projects/${projectId}/objects/${objectRow.id}`)}
				class="fw-semibold text-decoration-none text-black text-break"
			>
				{objectTitle}
			</a>
		</div>
		{#if collectionLabel}
			<div class="small text-body-secondary text-break">{collectionLabel}</div>
		{/if}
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
