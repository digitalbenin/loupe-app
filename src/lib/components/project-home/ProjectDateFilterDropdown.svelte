<script>
	import FilterSearchDropdown from '$lib/components/base/FilterSearchDropdown.svelte';

	let {
		fromValue = '',
		toValue = '',
		onApply = () => {},
		onClear = () => {},
		size = ''
	} = $props();

	let draftFrom = $state('');
	let draftTo = $state('');

	const summary = $derived.by(() => {
		const from = String(fromValue ?? '').trim();
		const to = String(toValue ?? '').trim();
		if (from && to) return `${from} to ${to}`;
		if (from) return `from ${from}`;
		if (to) return `to ${to}`;
		return '';
	});

	function handleOpen() {
		draftFrom = String(fromValue ?? '').trim();
		draftTo = String(toValue ?? '').trim();
	}

	function handleApply(close) {
		onApply({ eventDateFrom: draftFrom, eventDateTo: draftTo });
		close();
	}

	function handleClear(close) {
		onClear();
		close();
	}

	function handleRemove() {
		onClear();
	}
</script>

<FilterSearchDropdown
	items={[]}
	selectedIds={summary ? ['date'] : []}
	onChange={(values) => {
		if (values.length === 0) handleRemove();
	}}
	selectedLabels={{ date: summary }}
	label="Event dates"
	placeholder="Select date range..."
	onOpen={handleOpen}
	{size}
>
	{#snippet body({ close })}
		<div class="d-flex flex-column gap-2 px-2 py-1">
			<div class="d-flex flex-column gap-1">
				<label class="small text-body-secondary mb-0" for="date-from">From</label>
				<input
					id="date-from"
					type="date"
					class="form-control form-control-sm"
					bind:value={draftFrom}
				/>
			</div>
			<div class="d-flex flex-column gap-1">
				<label class="small text-body-secondary mb-0" for="date-to">To</label>
				<input id="date-to" type="date" class="form-control form-control-sm" bind:value={draftTo} />
			</div>
			<div class="d-flex gap-2">
				<button type="button" class="btn btn-primary btn-sm" onclick={() => handleApply(close)}>
					Apply
				</button>
				<button
					type="button"
					class="btn btn-outline-danger btn-sm"
					onclick={() => handleClear(close)}
				>
					Clear
				</button>
			</div>
		</div>
	{/snippet}
</FilterSearchDropdown>
