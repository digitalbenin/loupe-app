<script>
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';

	let {
		items = [],
		entity = 'objects',
		mode = 'multi',
		totalCount = 0,
		search = $bindable(''),
		selectedIds = $bindable([])
	} = $props();

	function toggle(id) {
		if (mode === 'single') {
			selectedIds = selectedIds.includes(id) ? [] : [id];
		} else {
			selectedIds = selectedIds.includes(id)
				? selectedIds.filter((sid) => sid !== id)
				: [...selectedIds, id];
		}
	}
</script>

<div class="vstack gap-3">
	<div class="position-relative">
		<input type="text" class="form-control" placeholder="Search..." bind:value={search} />
		<i
			class="bi bi-search position-absolute top-50 end-0 translate-middle-y me-3 text-body-secondary"
		></i>
	</div>
	<div class="vstack gap-2" style="max-height: 400px; overflow-y: auto;">
		{#each items as item (item.value)}
			<label
				class="d-flex align-items-center gap-3 p-2 border-bottom rounded cursor-pointer"
				class:bg-light={selectedIds.includes(item.value)}
			>
				<input
					type="checkbox"
					class="form-check-input flex-shrink-0"
					checked={selectedIds.includes(item.value)}
					onchange={() => toggle(item.value)}
				/>
				{#if entity === 'objects'}
					<EntityListMediaPreview media={item.media ?? []} size={48} />
				{/if}
				<div class="vstack gap-0 min-w-0">
					<div class="fw-medium text-truncate">{item.label}</div>
					<div class="small text-body-secondary text-truncate">
						{#if entity === 'objects'}
							{item.inventoryNumber || '—'}
						{:else}
							{item.type || '—'}
						{/if}
					</div>
				</div>
			</label>
		{/each}
		{#if !search.trim()}
			<div class="text-center small text-body-secondary py-3">
				Type above to search among {totalCount}
				{entity}
			</div>
		{:else if items.length === 10}
			<div class="text-center small text-body-secondary py-2">Keep typing to narrow results</div>
		{/if}
	</div>
</div>
