<script>
	import EntityListSelectionCheckbox from '$lib/components/shared/EntityListSelectionCheckbox.svelte';

	let {
		records = [],
		labelFor,
		formatValue,
		selectedIds = [],
		allSelected = false,
		someSelected = false,
		onToggleRecord = () => {},
		onToggleAll = () => {},
		onOpen,
		onDelete
	} = $props();

	const SELECT_COLUMN_WIDTH = '2.5rem';
	const COUNT_COLUMN_WIDTH = '12rem';
	const VIAF_COLUMN_WIDTH = '11rem';
	const WIKIDATA_COLUMN_WIDTH = '12rem';
	const NAME_COLUMN_WIDTH = `calc(100% - ${SELECT_COLUMN_WIDTH} - ${COUNT_COLUMN_WIDTH} - ${VIAF_COLUMN_WIDTH} - ${WIKIDATA_COLUMN_WIDTH})`;

	function isSelected(recordId) {
		return selectedIds.includes(recordId);
	}
</script>

<table
	class="table align-middle mb-0"
	style="width: 100%; table-layout: fixed; --bs-table-bg: transparent !important;"
>
	<colgroup>
		<col style={`width: ${SELECT_COLUMN_WIDTH};`} />
		<col style={`width: min(${NAME_COLUMN_WIDTH}, 320px);`} />
		<col style={`width: ${COUNT_COLUMN_WIDTH};`} />
		<col style={`width: ${VIAF_COLUMN_WIDTH};`} />
		<col style={`width: ${WIKIDATA_COLUMN_WIDTH};`} />
	</colgroup>

	<thead>
		<tr class="border-bottom border-secondary-subtle">
			<th class="px-2 py-2 text-center">
				<EntityListSelectionCheckbox
					checked={allSelected}
					indeterminate={someSelected}
					ariaLabel="Select all rows"
					disabled={!records.length}
					onChange={onToggleAll}
				/>
			</th>
			<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('name')}</th>
			<th class="py-2 fw-semibold small text-body-secondary text-start"
				>{labelFor('linkedEventsCount')}</th
			>
			<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('viafId')}</th>
			<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('wikidataId')}</th
			>
		</tr>
	</thead>

	<tbody>
		{#each records as record (record.id)}
			<tr class="border-top border-secondary-subtle">
				<td class="px-2 py-2 text-center align-middle">
					<EntityListSelectionCheckbox
						checked={isSelected(record.id)}
						ariaLabel={`Select ${record.name || record.id}`}
						onChange={(checked) => onToggleRecord(record.id, checked)}
					/>
				</td>
				<td class="py-2 align-middle">
					<button
						onclick={(event) => {
							event.preventDefault();
							onOpen(record);
						}}
						class="btn btn-link p-0 d-block w-100 text-start text-dark text-decoration-none text-break fw-semibold small"
					>
						{formatValue(record.name || record.id, 'name')}
					</button>
				</td>
				<td class="py-2 align-middle small text-body-secondary"
					>{formatValue(record.linkedEventsCount, 'linkedEventsCount')}</td
				>
				<td class="py-2 align-middle text-break small text-body-secondary"
					>{formatValue(record.viafId, 'viafId')}</td
				>
				<td class="py-2 align-middle text-break small text-body-secondary"
					>{formatValue(record.wikidataId, 'wikidataId')}</td
				>
			</tr>
		{/each}
	</tbody>
</table>
