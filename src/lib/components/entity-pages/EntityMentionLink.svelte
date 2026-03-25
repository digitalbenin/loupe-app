<script>
	import { resolve } from '$app/paths';
	import EntityListMediaPreview from './EntityListMediaPreview.svelte';

	let {
		projectId,
		entity,
		id = null,
		label = '—',
		media = [],
		showThumbnail = false,
		thumbnailSize = 40,
		truncate = false,
		variant = 'inline'
	} = $props();
</script>

{#if id}
	{#if variant === 'row'}
		<a
			href={resolve(`/projects/${projectId}/${entity}/${id}`)}
			class="d-flex align-items-center gap-2 rounded border px-2 py-2 text-decoration-none text-black w-100 min-w-0 bg-white"
		>
			{#if showThumbnail}
				<EntityListMediaPreview {media} />
			{/if}
			<span class:text-truncate={truncate} class="min-w-0 flex-grow-1">{label}</span>
			<i class="bi bi-box-arrow-up-right small flex-shrink-0"></i>
		</a>
	{:else}
		<a
			href={resolve(`/projects/${projectId}/${entity}/${id}`)}
			class="btn btn-link d-inline-flex align-items-center gap-1 p-0 text-start text-decoration-none text-black min-w-0"
		>
			{#if showThumbnail}
				<EntityListMediaPreview {media} size={thumbnailSize} />
			{/if}
			<span class:text-truncate={truncate} class="min-w-0">{label}</span>
			<i class="bi bi-box-arrow-up-right small"></i>
		</a>
	{/if}
{:else}
	<span>{label}</span>
{/if}