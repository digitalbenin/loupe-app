<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityListMediaPreview from '$lib/components/entity-pages/EntityListMediaPreview.svelte';
	import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';
	import { isImageMediaEntry, isPdfMediaEntry } from '$lib/services/assets.js';

	let { data } = $props();

	const scopedEntities = getScopedEntities();
	const thumbnailEntities = new Set(['objects', 'references']);

	function hasImageMedia(media) {
		return Array.isArray(media) && media.some((path) => isImageMediaEntry(path));
	}

	function hasPdfMedia(media) {
		return Array.isArray(media) && media.some((path) => isPdfMediaEntry(path));
	}

	function shouldShowThumbnail(entity, item) {
		return thumbnailEntities.has(entity) && hasImageMedia(item?.media);
	}

	function shouldShowPdfIcon(entity, item) {
		return entity === 'references' && !hasImageMedia(item?.media) && hasPdfMedia(item?.media);
	}
</script>

<svelte:head>
	<title>{data.project.title} - Recent Entities</title>
</svelte:head>

<section class="d-flex flex-column gap-2 mb-4">
	<h1 class="mb-0">Recent Entities</h1>
	<p class="mb-0 text-body-secondary">{data.project.description || 'No description yet.'}</p>
</section>

{#if data.recentError}
	<div class="alert alert-danger">{data.recentError}</div>
{/if}

<div class="d-flex flex-column gap-4">
	{#each scopedEntities as entity (entity)}
		{@const config = ENTITY_CONFIG[entity]}
		{@const items = data.recent[entity] ?? []}
		<section class="card border-secondary-subtle shadow-sm">
			<div class="card-body d-flex flex-column gap-3">
				<div class="d-flex align-items-center gap-2 flex-wrap">
					<span
						class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center p-2 lh-1"
					>
						<i class={`bi bi-${config.icon}`}></i>
					</span>
					<h5 class="mb-0 fw-semibold">Recent {config.label}</h5>
					<div class="ms-auto d-flex gap-2 flex-wrap">
						<BaseButton
							class="btn btn-sm btn-outline-secondary"
							icon="list"
							text="Show all"
							onClick={() => goto(resolve(`/projects/${data.projectId}/${entity}`))}
						/>
						<BaseButton
							class="btn btn-sm btn-primary"
							icon="plus-circle"
							text="Create new"
							onClick={() => goto(resolve(`/projects/${data.projectId}/${entity}/create`))}
						/>
					</div>
				</div>

				{#if items.length === 0}
					<p class="text-body-secondary small mb-0">No {config.label.toLowerCase()} yet.</p>
				{:else}
					<div class="d-flex flex-wrap gap-2">
						{#each items as item (item.id)}
							<a
								href={resolve(`/projects/${data.projectId}/${entity}/${item.id}`)}
								class="btn btn-light border d-flex align-items-center gap-2 p-2 text-start"
								style="max-width: 220px; min-width: 0;"
							>
								{#if shouldShowThumbnail(entity, item)}
									<EntityListMediaPreview media={item.media ?? []} />
								{:else if shouldShowPdfIcon(entity, item)}
									<span
										class="d-flex align-items-center justify-content-center flex-shrink-0 rounded bg-white"
										style="width:40px;height:40px;"
									>
										<i class="bi bi-file-pdf-fill text-danger fs-5"></i>
									</span>
								{/if}
								<span class="text-truncate small" style="max-width: 140px;">
									{item[config.titleField] || item.id}
								</span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
		</section>
	{/each}
</div>
