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
	const TITLE_COLUMN_MIN_WIDTH = '9rem';
	const COUNT_COLUMN_WIDTH = '4rem';
	const TYPE_COLUMN_WIDTH = '9rem';
	const DATE_COLUMN_WIDTH = '9rem';
	const LOCATION_COLUMN_WIDTH = '12rem';
	const TITLE_COLUMN_WIDTH = `max(${TITLE_COLUMN_MIN_WIDTH}, calc(100% - ${SELECT_COLUMN_WIDTH} - ${COUNT_COLUMN_WIDTH} - ${TYPE_COLUMN_WIDTH} - ${DATE_COLUMN_WIDTH} - ${LOCATION_COLUMN_WIDTH} - ${LOCATION_COLUMN_WIDTH}))`;
	const TABLE_MIN_WIDTH = `calc(${SELECT_COLUMN_WIDTH} + ${TITLE_COLUMN_MIN_WIDTH} + ${COUNT_COLUMN_WIDTH} + ${TYPE_COLUMN_WIDTH} + ${DATE_COLUMN_WIDTH} + ${LOCATION_COLUMN_WIDTH} + ${LOCATION_COLUMN_WIDTH})`;

	function isSelected(recordId) {
		return selectedIds.includes(recordId);
	}
</script>

<div class="table-responsive">
	<table
		class="table align-middle mb-0"
		style={`width: 100%; min-width: ${TABLE_MIN_WIDTH}; table-layout: fixed; --bs-table-bg: transparent !important;`}
	>
		<colgroup>
			<col style={`width: ${SELECT_COLUMN_WIDTH};`} />
			<col style={`width: min(${TITLE_COLUMN_WIDTH}, 480px);`} />
			<col style={`width: ${COUNT_COLUMN_WIDTH};`} />
			<col style={`width: ${TYPE_COLUMN_WIDTH};`} />
			<col style={`width: ${DATE_COLUMN_WIDTH};`} />
			<col style={`width: ${LOCATION_COLUMN_WIDTH};`} />
			<col style={`width: ${LOCATION_COLUMN_WIDTH};`} />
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
				<th class="py-2 fw-semibold small text-body-secondary text-start text-wrap lh-sm"
					>{labelFor('title')}</th
				>
				<th class="py-2 fw-semibold small text-body-secondary text-start"
					>{labelFor('linkedObjectsCount')}</th
				>
				<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('type')}</th>
				<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('dateEdtf')}</th
				>
				<th class="py-2 fw-semibold small text-body-secondary text-start"
					>{labelFor('locationStart')}</th
				>
				<th class="py-2 fw-semibold small text-body-secondary text-start"
					>{labelFor('locationEnd')}</th
				>
			</tr>
		</thead>

		<tbody>
			{#each records as record (record.id)}
				<tr class="border-top border-secondary-subtle">
					<td class="px-2 py-2 text-center align-middle">
						<EntityListSelectionCheckbox
							checked={isSelected(record.id)}
							ariaLabel={`Select ${String(record.title ?? '').trim() || 'untitled'}`}
							onChange={(checked) => onToggleRecord(record.id, checked)}
						/>
					</td>
					<td class="align-middle">
						<button
							onclick={(event) => {
								event.preventDefault();
								onOpen(record);
							}}
							class="btn btn-link p-0 d-block w-100 text-start text-dark text-decoration-none text-break fw-semibold small"
						>
							{formatValue(String(record.title ?? '').trim() || 'untitled', 'title')}
						</button>
					</td>
					<td class="py-2 align-middle small text-body-secondary"
						>{formatValue(record.linkedObjectsCount, 'linkedObjectsCount')}</td
					>
					<td class="py-2 align-middle text-break small text-body-secondary"
						>{formatValue(record.type, 'type')}</td
					>
					<td class="py-2 align-middle text-break small text-body-secondary"
						>{formatValue(record.dateEdtf, 'dateEdtf')}</td
					>
					<td class="py-2 align-middle text-break small text-body-secondary"
						>{formatValue(record.locationStart, 'locationStart')}</td
					>
					<td class="py-2 align-middle text-break small text-body-secondary"
						>{formatValue(record.locationEnd, 'locationEnd')}</td
					>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
