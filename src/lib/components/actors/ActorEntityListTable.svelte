<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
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

	const SELECT_COLUMN_WIDTH = '3rem';
	const COUNT_COLUMN_WIDTH = '4rem';
	const VIAF_COLUMN_WIDTH = '11rem';
	const WIKIDATA_COLUMN_WIDTH = '12rem';
	const UPDATED_AT_COLUMN_WIDTH = '12rem';
	const ACTIONS_COLUMN_WIDTH = '6.75rem';
	const NAME_COLUMN_WIDTH = `calc(100% - ${SELECT_COLUMN_WIDTH} - ${COUNT_COLUMN_WIDTH} - ${VIAF_COLUMN_WIDTH} - ${WIKIDATA_COLUMN_WIDTH} - ${UPDATED_AT_COLUMN_WIDTH} - ${ACTIONS_COLUMN_WIDTH})`;

	function isSelected(recordId) {
		return selectedIds.includes(recordId);
	}
</script>

<table class="table align-middle mb-0" style="width: 100%; table-layout: fixed;">
	<colgroup>
		<col style={`width: ${SELECT_COLUMN_WIDTH};`} />
		<col style={`width: ${NAME_COLUMN_WIDTH};`} />
		<col style={`width: ${COUNT_COLUMN_WIDTH};`} />
		<col style={`width: ${VIAF_COLUMN_WIDTH};`} />
		<col style={`width: ${WIKIDATA_COLUMN_WIDTH};`} />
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
			<th scope="col" class="text-start text-nowrap">{labelFor('name')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('linkedEventsCount')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('viafId')}</th>
			<th scope="col" class="text-start text-nowrap">{labelFor('wikidataId')}</th>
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
						ariaLabel={`Select ${record.name || record.id}`}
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
						{formatValue(record.name || record.id, 'name')}
					</button>
				</td>
				<td class="align-middle">{formatValue(record.linkedEventsCount, 'linkedEventsCount')}</td>
				<td class="align-middle text-break">{formatValue(record.viafId, 'viafId')}</td>
				<td class="align-middle text-break">{formatValue(record.wikidataId, 'wikidataId')}</td>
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
