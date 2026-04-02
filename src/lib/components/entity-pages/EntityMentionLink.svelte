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
		wrap = false,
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
			class={`btn btn-link gap-1 p-0 text-start text-decoration-none text-black min-w-0 ${wrap ? 'd-inline-block w-100' : 'd-inline-flex align-items-center'}`}
		>
			{#if showThumbnail}
				<EntityListMediaPreview {media} size={thumbnailSize} />
			{/if}
			<span class:text-truncate={truncate} class:entity-mention-link__label--wrap={wrap} class="min-w-0">{label}</span>
			<i class="bi bi-box-arrow-up-right small" class:entity-mention-link__icon--wrap={wrap}></i>
		</a>
	{/if}
{:else}
	<span>{label}</span>
{/if}

<style>
	.entity-mention-link__label--wrap {
		white-space: normal;
		overflow-wrap: anywhere;
	}

	.entity-mention-link__icon--wrap {
		display: inline;
		margin-left: 0.25rem;
	}
</style>