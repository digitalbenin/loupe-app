<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';

	let {
		entries = $bindable([]),
		valueLabel = 'Value',
		valuePlaceholder = '',
		valueType = 'text'
	} = $props();

	function createEntry() {
		return {
			id: crypto.randomUUID(),
			value: ''
		};
	}

	let phantomEntry = $state(createEntry());
	const rows = $derived([...(entries ?? []), phantomEntry]);

	function updateRow(rowId, nextValue) {
		if (rowId === phantomEntry.id) {
			entries = [...entries, { ...phantomEntry, value: nextValue }];
			phantomEntry = createEntry();
			return;
		}

		entries = entries.map((entry) =>
			entry.id === rowId ? { ...entry, value: nextValue } : entry
		);
	}

	function removeRow(rowId) {
		entries = entries.filter((entry) => entry.id !== rowId);
	}
</script>

<div class="d-flex flex-column gap-2">
	<div class="row g-2 small text-body-secondary fw-semibold px-1">
		<div class="col-12 col-md-11">{valueLabel}</div>
		<div class="col-12 col-md-1"></div>
	</div>

	{#each rows as row (row.id)}
		<div class="row g-2 align-items-start">
			<div class="col-12 col-md-6">
				<BaseInput
					type={valueType}
					value={row.value}
					placeholder={valuePlaceholder || valueLabel}
					customClass="w-100 font-monospace"
					onInput={(event) => updateRow(row.id, event.currentTarget.value)}
				/>
			</div>
			<div class="col-12 col-md-1 d-flex justify-content-md-start ms-2">
				{#if row.id !== phantomEntry.id}
					<BaseButton
						class="btn btn-sm btn-outline-danger"
						icon="trash"
						text=""
						title="Remove row"
						onClick={() => removeRow(row.id)}
					/>
				{/if}
			</div>
		</div>
	{/each}
</div>
