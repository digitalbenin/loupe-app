<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityListSelectionCheckbox from './EntityListSelectionCheckbox.svelte';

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

	const SELECT_COLUMN_WIDTH = '3rem';
	const COUNT_COLUMN_WIDTH = '4rem';
	const TYPE_COLUMN_WIDTH = '9rem';
	const DATE_COLUMN_WIDTH = '9rem';
	const LOCATION_COLUMN_WIDTH = '12rem';
	const UPDATED_AT_COLUMN_WIDTH = '12rem';
	const ACTIONS_COLUMN_WIDTH = '6.75rem';
	const TITLE_COLUMN_WIDTH = `calc(100% - ${SELECT_COLUMN_WIDTH} - ${COUNT_COLUMN_WIDTH} - ${TYPE_COLUMN_WIDTH} - ${DATE_COLUMN_WIDTH} - ${LOCATION_COLUMN_WIDTH} - ${LOCATION_COLUMN_WIDTH} - ${UPDATED_AT_COLUMN_WIDTH} - ${ACTIONS_COLUMN_WIDTH})`;

	function isSelected(recordId) {
		return selectedIds.includes(recordId);
	}
</script>

<table class="table align-middle mb-0" style="width: 100%; table-layout: fixed;">
	<colgroup>
		<col style={`width: ${SELECT_COLUMN_WIDTH};`} />
		<col style={`width: ${TITLE_COLUMN_WIDTH};`} />
		<col style={`width: ${COUNT_COLUMN_WIDTH};`} />
		<col style={`width: ${TYPE_COLUMN_WIDTH};`} />
		<col style={`width: ${DATE_COLUMN_WIDTH};`} />
		<col style={`width: ${LOCATION_COLUMN_WIDTH};`} />
		<col style={`width: ${LOCATION_COLUMN_WIDTH};`} />
		<col style={`width: ${UPDATED_AT_COLUMN_WIDTH};`} />
		<col style={`width: ${ACTIONS_COLUMN_WIDTH};`} />
	</colgroup>

	<thead class="bg-body-tertiary">
		<tr>
			<th scope="col" class="px-3 text-center align-middle">
				<EntityListSelectionCheckbox
					checked={allSelected}
					indeterminate={someSelected}
					ariaLabel="Select all rows"
					disabled={!records.length}
					onChange={onToggleAll}
				/>
			</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('title')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('linkedObjectsCount')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('type')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('dateEdtf')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('locationStart')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('locationEnd')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('updatedAt')}</th>
			<th scope="col" class="text-start text-nowrap">Actions</th>
		</tr>
	</thead>

	<tbody>
		{#each records as record (record.id)}
			<tr>
				<td class="px-3 text-center align-middle">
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
						class="btn btn-link p-0 d-block w-100 text-start text-dark text-decoration-none text-break"
					>
						{formatValue(String(record.title ?? '').trim() || 'untitled', 'title')}
					</button>
				</td>
				<td class="align-middle">{formatValue(record.linkedObjectsCount, 'linkedObjectsCount')}</td>
				<td class="align-middle text-break">{formatValue(record.type, 'type')}</td>
				<td class="align-middle text-break">{formatValue(record.dateEdtf, 'dateEdtf')}</td>
				<td class="align-middle text-break">{formatValue(record.locationStart, 'locationStart')}</td>
				<td class="align-middle text-break">{formatValue(record.locationEnd, 'locationEnd')}</td>
				<td class="align-middle text-break">{formatValue(record.updatedAt, 'updatedAt')}</td>
				<td class="align-middle">
					<BaseButton
						class="btn btn-sm btn-outline-danger"
						icon="trash"
						text="Delete"
						onClick={() => onDelete(record)}
					/>
				</td>
			</tr>
		{/each}
	</tbody>
</table>