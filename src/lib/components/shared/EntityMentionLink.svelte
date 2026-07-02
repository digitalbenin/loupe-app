<script>
	import { resolve } from '$app/paths';
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';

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

	const displayLabel = $derived.by(() => {
		const normalizedLabel = String(label ?? '').trim();

		if (entity === 'events') {
			return normalizedLabel || 'untitled';
		}

		return normalizedLabel || '—';
	});

	function getInlineClasses() {
		if (variant === 'inline-code') {
			return `${wrap ? 'd-inline-flex flex-wrap align-items-center' : 'd-inline-flex align-items-center'} min-w-0 rounded-2 border border-primary-subtle bg-primary-subtle px-1 py-0 font-monospace text-black text-decoration-none`;
		}

		if (variant === 'text-link') {
			return `${wrap ? 'd-inline-flex flex-wrap align-items-center w-100' : 'd-inline-flex align-items-center'} gap-1 min-w-0 text-black text-decoration-none user-select-auto pt-2 pb-0 mb-0`;
		}

		return `btn btn-link gap-1 p-0 text-start text-decoration-none text-black min-w-0 ${wrap ? 'd-inline-flex flex-wrap align-items-center w-100' : 'd-inline-flex align-items-center'}`;
	}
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
			<span class:text-truncate={truncate} class="min-w-0 flex-grow-1">{displayLabel}</span>
			<i class="bi bi-box-arrow-up-right small flex-shrink-0"></i>
		</a>
	{:else}
		<a href={resolve(`/projects/${projectId}/${entity}/${id}`)} class={getInlineClasses()}>
			{#if showThumbnail}
				<EntityListMediaPreview {media} size={thumbnailSize} />
			{/if}
			<span class:text-truncate={truncate && !wrap} class:text-break={wrap} class="min-w-0"
				>{displayLabel}</span
			>
			{#if variant === 'inline'}
				<i class="bi bi-box-arrow-up-right small opacity-75"></i>
			{/if}
		</a>
	{/if}
{:else}
	<span>{displayLabel}</span>
{/if}
