<script>
	import { resolve } from '$app/paths';
	import EntityListMediaPreview from '$lib/components/entity-pages/EntityListMediaPreview.svelte';
	import ProjectEventTile from './ProjectEventTile.svelte';
	import Timeline from './Timeline.svelte';

	let { projectId, objectRow, isLast = false, xScale } = $props();

	const objectTitle = $derived(
		String(objectRow?.title ?? '').trim() || objectRow?.id || 'Untitled object'
	);
	const linkedEvents = $derived(
		Array.isArray(objectRow?.linkedEvents) ? objectRow.linkedEvents : []
	);
</script>

<div class="d-flex align-items-start gap-3 mt-2 position-sticky start-0">
	<EntityListMediaPreview media={objectRow?.media ?? []} size={44} />
	<div class="d-flex flex-column gap-1 min-w-0">
		<a
			href={resolve(`/projects/${projectId}/objects/${objectRow.id}`)}
			class="fw-semibold text-decoration-none text-black text-break"
		>
			{objectTitle}
		</a>
	</div>
</div>
