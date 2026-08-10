<script>
	import { DropdownMenu } from 'bits-ui';
	import { onDestroy } from 'svelte';
	import { watch } from 'runed';
	import { IconChevronDown } from '@tabler/icons-svelte';
	import FilterSearchDropdownItem from './FilterSearchDropdownItem.svelte';
	import FilterSearchDropdownBadge from './FilterSearchDropdownBadge.svelte';

	let {
		items = [],
		selectedIds = $bindable([]),
		single = false,
		singleValue = $bindable(''),
		placeholder = 'Search...',
		label = '',
		maxResults = 20,
		emptyMessage = 'No results found',
		loading = false,
		id = crypto.randomUUID(),
		width = 'trigger',
		labelAction = null,
		align = 'start',
		onChange = null,
		selectedLabels = {},
		showSelected = true,
		item = null,
		selectedItem = null,
		body = null,
		onOpen = null,
		size = ''
	} = $props();

	const isSm = $derived(size === 'sm');
	const closeOnSelect = $derived(single);

	const dropdownWidthStyle = $derived.by(() => {
		if (width === 'trigger') return 'width: var(--bits-floating-anchor-width);';
		return `width: ${typeof width === 'number' ? width + 'px' : width};`;
	});

	const alignEndStyle = $derived(align === 'end' ? 'right: 0; left: auto;' : '');

	let open = $state(false);
	let searchTerm = $state('');

	// Workaround for bits-ui pointer-events bug
	watch(
		() => open,
		(isOpen, wasOpen) => {
			if (!isOpen && wasOpen) {
				searchTerm = '';
				setTimeout(() => (document.body.style.pointerEvents = ''), 100);
			}
			if (isOpen && !wasOpen) onOpen?.();
		}
	);

	onDestroy(() => setTimeout(() => (document.body.style.pointerEvents = ''), 100));

	const filteredItems = $derived.by(() => {
		const visible = items.filter((row) => {
			const count = Number(row.count);
			return !Number.isFinite(count) || count !== 0 || isSelected(row.id);
		});
		if (!searchTerm.trim()) return visible.slice(0, maxResults);
		const term = searchTerm.toLowerCase();
		return visible
			.filter((row) => (row.label || '').toLowerCase().includes(term))
			.slice(0, maxResults);
	});

	const selectedItems = $derived.by(() => {
		if (single) {
			const found = items.find((item) => item.id === singleValue);
			if (found) return [found];
			if (singleValue && selectedLabels[singleValue]) {
				return [{ id: singleValue, label: selectedLabels[singleValue] }];
			}
			return [];
		}
		const foundItems = items.filter((item) => selectedIds.includes(item.id));
		const foundIds = new Set(foundItems.map((item) => item.id));
		const fallbackItems = selectedIds
			.filter((id) => !foundIds.has(id))
			.map((id) => ({ id, label: selectedLabels[id] || id }));
		return [...foundItems, ...fallbackItems];
	});

	function isSelected(itemId) {
		if (single) return singleValue === itemId;
		return selectedIds.includes(itemId);
	}

	function toggleItem(itemId) {
		if (single) {
			singleValue = singleValue === itemId ? '' : itemId;
			onChange?.(singleValue);
			return;
		}
		selectedIds = selectedIds.includes(itemId)
			? selectedIds.filter((id) => id !== itemId)
			: [...selectedIds, itemId];
		onChange?.(selectedIds);
	}

	function removeItem(itemId) {
		if (single && singleValue === itemId) {
			singleValue = '';
			onChange?.(singleValue);
			return;
		}
		selectedIds = selectedIds.filter((id) => id !== itemId);
		onChange?.(selectedIds);
	}

	function handleSearchInput(event) {
		searchTerm = event.currentTarget.value;
		open = true;
	}
</script>

<div class="w-100">
	{#if label}
		<div class="d-flex align-items-center justify-content-between mb-1">
			<label class="form-label fw-semibold mb-0" for="{id}-search">{label}</label>
			{#if labelAction}
				{@render labelAction()}
			{/if}
		</div>
	{/if}

	<DropdownMenu.Root bind:open>
		<DropdownMenu.Trigger asChild>
			{#snippet child({ props })}
				<div {...props} class="input-group">
					<input
						id="{id}-search"
						type="text"
						class="form-control {isSm ? 'form-control-sm' : ''}"
						{placeholder}
						value={searchTerm}
						oninput={handleSearchInput}
						autocomplete="off"
						onclick={(e) => e.stopPropagation()}
					/>
					<button
						type="button"
						class="btn btn-secondary d-inline-flex align-items-center {isSm ? 'btn-sm' : ''}"
						aria-label="Open dropdown"
					>
						<IconChevronDown size={14} stroke={1.5} />
					</button>
				</div>
			{/snippet}
		</DropdownMenu.Trigger>

		<DropdownMenu.Portal>
			<DropdownMenu.Content
				side="bottom"
				{align}
				sideOffset={4}
				onOpenAutoFocus={(e) => e.preventDefault()}
				style="z-index: 9999; position: fixed;"
			>
				{#snippet child({ wrapperProps, props, open: isOpen })}
					{#if isOpen}
						<div {...wrapperProps} style="{wrapperProps.style}; z-index: 100000;">
							<div
								{...props}
								class="dropdown-menu show shadow-sm border-0 rounded-2 {isSm
									? 'px-1 py-1'
									: 'px-1 py-2'}"
								style="{dropdownWidthStyle} {alignEndStyle} max-height: 320px; overflow-y: auto;"
							>
								{#if body}
									{@render body({ close: () => (open = false) })}
								{:else if loading}
									<div class="px-3 py-2 text-body-secondary small">
										<span
											class="spinner-border spinner-border-sm me-2"
											role="status"
											aria-hidden="true"
										></span>
										Loading...
									</div>
								{:else if filteredItems.length === 0}
									<div class="px-3 py-2 text-body-secondary small">{emptyMessage}</div>
								{:else}
									{#each filteredItems as row (row.id)}
										{#if item}
											{@render item({
												item: row,
												selected: isSelected(row.id),
												toggle: () => toggleItem(row.id)
											})}
										{:else}
											<FilterSearchDropdownItem
												item={row}
												selected={isSelected(row.id)}
												{closeOnSelect}
												onToggle={() => toggleItem(row.id)}
											/>
										{/if}
									{/each}
								{/if}
							</div>
						</div>
					{/if}
				{/snippet}
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>

	{#if showSelected && selectedItems.length > 0}
		<div class="d-flex flex-column gap-1 mt-1">
			{#each selectedItems as entry (entry.id)}
				{#if selectedItem}
					{@render selectedItem({ item: entry, remove: () => removeItem(entry.id) })}
				{:else}
					<FilterSearchDropdownBadge
						item={entry}
						small={isSm}
						onRemove={() => removeItem(entry.id)}
					/>
				{/if}
			{/each}
		</div>
	{/if}
</div>

<style>
	.dropdown-item:hover:not(.disabled) {
		background-color: var(--bs-light);
	}

	.dropdown-item.disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
