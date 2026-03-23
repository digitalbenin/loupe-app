<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';

	let {
		entries = $bindable([]),
		keyLabel = 'Key',
		valueLabel = 'Value',
		keyPlaceholder = '',
		valuePlaceholder = '',
		valueType = 'text'
	} = $props();

	function createEntry() {
		return {
			id: crypto.randomUUID(),
			key: '',
			value: ''
		};
	}

	let phantomEntry = $state(createEntry());
	const rows = $derived([...(entries ?? []), phantomEntry]);

	function updateRow(rowId, field, nextValue) {
		if (rowId === phantomEntry.id) {
			entries = [...entries, { ...phantomEntry, [field]: nextValue }];
			phantomEntry = createEntry();
			return;
		}

		entries = entries.map((entry) =>
			entry.id === rowId ? { ...entry, [field]: nextValue } : entry
		);
	}

	function removeRow(rowId) {
		entries = entries.filter((entry) => entry.id !== rowId);
	}
</script>

<div class="d-flex flex-column gap-2">
	<div class="row g-2 small text-body-secondary fw-semibold px-1">
		<div class="col-12 col-md-4">{keyLabel}</div>
		<div class="col-12 col-md-7">{valueLabel}</div>
		<div class="col-12 col-md-1"></div>
	</div>

	{#each rows as row (row.id)}
		<div class="row g-2 align-items-start">
			<div class="col-12 col-md-4">
				<BaseInput
					value={row.key}
					placeholder={keyPlaceholder || keyLabel}
					customClass="w-100"
					onInput={(event) => updateRow(row.id, 'key', event.currentTarget.value)}
				/>
			</div>
			<div class="col-12 col-md-7">
				<BaseInput
					type={valueType}
					value={row.value}
					placeholder={valuePlaceholder || valueLabel}
					customClass="w-100"
					onInput={(event) => updateRow(row.id, 'value', event.currentTarget.value)}
				/>
			</div>
			<div class="col-12 col-md-1 d-flex justify-content-md-end">
				{#if row.id !== phantomEntry.id}
					<BaseButton
						class="btn btn-sm btn-outline-secondary"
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
