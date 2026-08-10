<script>
	import { IconChevronDown } from '@tabler/icons-svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';
	import { EVENT_TYPE_LABELS, getEventTypeBadgeStyle } from '$lib/config/event-types.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';

	let {
		items = [],
		entity = 'objects',
		mode = 'multi',
		totalCount = 0,
		search = $bindable(''),
		selectedIds = $bindable([]),
		eventType = $bindable(''),
		availableTypes = []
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

	const selectedTypeLabel = $derived(
		eventType && availableTypes.includes(eventType)
			? (EVENT_TYPE_LABELS[eventType] ?? eventType)
			: 'All event types'
	);
</script>

<div class="vstack gap-3">
	<!-- Filter + search row: event type dropdown (left) + search field (right) -->
	<div class="d-flex gap-2 align-items-center">
		{#if entity === 'events'}
			<BaseDropdownMenu
				triggerClass="btn btn-outline-secondary d-flex align-items-center gap-2 flex-shrink-0"
				contentProps={{ style: 'min-width: 200px;' }}
				side="bottom"
				align="start"
				sideOffset={4}
			>
				{#snippet trigger()}
					<span>{selectedTypeLabel}</span>
					<IconChevronDown size={16} stroke={1.5} />
				{/snippet}
				{#snippet children({ close })}
					<button
						class="dropdown-item rounded px-2 py-1 cursor-pointer"
						class:bg-light={!eventType}
						onclick={() => {
							eventType = '';
							close();
						}}
					>
						All event types
					</button>
					<div style="max-height: 300px; overflow-y: auto;">
						{#each availableTypes as value (value)}
							<button
								class="dropdown-item rounded px-2 py-1 cursor-pointer"
								class:bg-light={eventType === value}
								onclick={() => {
									eventType = value;
									close();
								}}
							>
								{EVENT_TYPE_LABELS[value] ?? value}
							</button>
						{/each}
					</div>
				{/snippet}
			</BaseDropdownMenu>
		{/if}

		<div class="position-relative flex-grow-1">
			<input type="text" class="form-control" placeholder="Search" bind:value={search} />
			<i
				class="bi bi-search position-absolute top-50 end-0 translate-middle-y me-3 text-body-secondary"
			></i>
		</div>
	</div>

	<!-- Results list, bordered like the Figma step -->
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
					{#if entity === 'objects'}
						<div class="fw-medium text-truncate">{item.label}</div>
						<div class="small text-body-secondary text-truncate">
							{item.inventoryNumber || '—'}
						</div>
					{:else}
						<div class="d-flex align-items-center gap-2 mb-1">
							<span class="badge" style={getEventTypeBadgeStyle(item.type)}
								>{EVENT_TYPE_LABELS[item.type] ?? item.type}</span
							>
						</div>
						<div class="text-truncate" style="font-size: 14px;">{item.label}</div>
						<div class="small text-body-secondary text-truncate">
							{getEventDatePhrase(item.dateEdtf)}
						</div>
					{/if}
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
