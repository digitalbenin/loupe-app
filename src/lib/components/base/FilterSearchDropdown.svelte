<script>
	import { DropdownMenu } from 'bits-ui';
	import { onDestroy } from 'svelte';
	import { watch } from 'runed';

	let {
		items = [],
		selectedIds = $bindable([]),
		single = false,
		singleValue = $bindable(''),
		placeholder = 'Search...',
		label = '',
		maxResults = 10,
		emptyMessage = 'No results found',
		loading = false,
		id = crypto.randomUUID(),
		width = 'trigger',
		labelAction = null,
		align = 'start'
	} = $props();

	const dropdownWidthStyle = $derived.by(() => {
		if (width === 'trigger') {
			return 'width: var(--bits-floating-anchor-width);';
		}
		return `width: ${typeof width === 'number' ? width + 'px' : width};`;
	});

	const contentStyle = $derived.by(() => {
		let base = 'z-index: 9999; position: fixed;';
		if (align === 'end') {
			base += ' right: 0; left: auto;';
		}
		return base;
	});

	let open = $state(false);
	let searchTerm = $state('');

	// Workaround for bits-ui pointer-events bug
	watch(
		() => open,
		(isOpen, wasOpen) => {
			if (!isOpen && wasOpen) {
				searchTerm = '';
				setTimeout(() => {
					document.body.style.pointerEvents = '';
				}, 100);
			}
		}
	);

	onDestroy(() => {
		setTimeout(() => {
			document.body.style.pointerEvents = '';
		}, 100);
	});

	const filteredItems = $derived.by(() => {
		if (!searchTerm.trim()) {
			return items.slice(0, maxResults);
		}
		const term = searchTerm.toLowerCase();
		return items
			.filter((item) => (item.label || '').toLowerCase().includes(term))
			.slice(0, maxResults);
	});

	const selectedItems = $derived.by(() => {
		if (single) {
			return items.filter((item) => item.id === singleValue);
		}
		return items.filter((item) => selectedIds.includes(item.id));
	});

	function isSelected(itemId) {
		if (single) return singleValue === itemId;
		return selectedIds.includes(itemId);
	}

	function toggleItem(itemId) {
		if (single) {
			singleValue = singleValue === itemId ? '' : itemId;
			return;
		}
		if (selectedIds.includes(itemId)) {
			selectedIds = selectedIds.filter((id) => id !== itemId);
		} else {
			selectedIds = [...selectedIds, itemId];
		}
	}

	function removeItem(itemId) {
		if (single && singleValue === itemId) {
			singleValue = '';
			return;
		}
		selectedIds = selectedIds.filter((id) => id !== itemId);
	}

	function handleSearchInput(event) {
		searchTerm = event.currentTarget.value;
		open = true;
	}

	function handleDropdownButtonClick() {
		searchTerm = '';
		open = true;
	}
</script>

<div class="d-flex flex-column gap-2">
	{#if label}
		<div class="d-flex align-items-center justify-content-between">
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
						class="form-control"
						{placeholder}
						value={searchTerm}
						oninput={handleSearchInput}
						autocomplete="off"
						onclick={(e) => e.stopPropagation()}
					/>
					<button type="button" class="btn btn-secondary" aria-label="Open dropdown">
						<i class="bi bi-chevron-down"></i>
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
				style={contentStyle}
			>
				{#snippet child({ wrapperProps, props, open: isOpen })}
					{#if isOpen}
						<div {...wrapperProps} style="{wrapperProps.style}; z-index: 100000;">
							<div
								{...props}
								class="dropdown-menu show shadow-sm border-0 rounded-2 px-1 py-2"
								style="{dropdownWidthStyle} max-height: 320px; overflow-y: auto;"
							>
								{#if loading}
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
									{#each filteredItems as item (item.id)}
										<DropdownMenu.Item
											class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
											onclick={() => toggleItem(item.id)}
										>
											<input
												type="checkbox"
												class="form-check-input m-0 flex-shrink-0"
												checked={isSelected(item.id)}
												onchange={() => toggleItem(item.id)}
												onclick={(e) => e.stopPropagation()}
											/>
											<span class="text-truncate">{item.label}</span>
										</DropdownMenu.Item>
									{/each}
								{/if}
							</div>
						</div>
					{/if}
				{/snippet}
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>

	{#if selectedItems.length > 0}
		<div class="d-flex flex-wrap gap-1">
			{#each selectedItems as item (item.id)}
				<button
					type="button"
					class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 rounded-pill"
					onclick={() => removeItem(item.id)}
					aria-label="Remove {item.label}"
				>
					<span class="text-truncate">{item.label}</span>
					<i class="bi bi-x"></i>
				</button>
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
