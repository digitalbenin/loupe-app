<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityListMediaPreview from './EntityListMediaPreview.svelte';
	import EntityListSelectionCheckbox from './EntityListSelectionCheckbox.svelte';

	let {
		records = [],
		labelFor,
		formatValue,
		showMediaPreview = false,
		selectedIds = [],
		allSelected = false,
		someSelected = false,
		onToggleRecord = () => {},
		onToggleAll = () => {},
		onOpen,
		onDelete
	} = $props();

	const SELECT_COLUMN_WIDTH = '3rem';
	const COUNT_COLUMN_WIDTH = '5rem';
	const COLLECTION_COLUMN_WIDTH = '16rem';
	const INVENTORY_COLUMN_WIDTH = '8rem';
	const UPDATED_AT_COLUMN_WIDTH = '10rem';
	const ACTIONS_COLUMN_WIDTH = '6.75rem';
	const TITLE_COLUMN_WIDTH = `calc(100% - ${SELECT_COLUMN_WIDTH} - ${COUNT_COLUMN_WIDTH} - ${COLLECTION_COLUMN_WIDTH} - ${INVENTORY_COLUMN_WIDTH} - ${UPDATED_AT_COLUMN_WIDTH} - ${ACTIONS_COLUMN_WIDTH})`;

	function isSelected(recordId) {
		return selectedIds.includes(recordId);
	}
</script>

<table class="table align-middle mb-0" style="width: 100%; table-layout: fixed;">
	<colgroup>
		<col style={`width: ${SELECT_COLUMN_WIDTH};`} />
		<col style={`width: ${TITLE_COLUMN_WIDTH};`} />
		<col style={`width: ${COUNT_COLUMN_WIDTH};`} />
		<col style={`width: ${COLLECTION_COLUMN_WIDTH};`} />
		<col style={`width: ${INVENTORY_COLUMN_WIDTH};`} />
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
			<th scope="col" class="text-start text-wrap lh-sm">{labelFor('title')}</th>
			<th scope="col" class="text-start text-wrap lh-sm">{labelFor('linkedEventsCount')}</th>
			<th scope="col" class="text-start text-wrap lh-sm">{labelFor('collection')}</th>
			<th scope="col" class="text-start text-wrap lh-sm">{labelFor('inventoryNumber')}</th>
			<th scope="col" class="text-start text-wrap lh-sm">{labelFor('updatedAt')}</th>
			<th scope="col" class="text-start text-wrap lh-sm">Actions</th>
		</tr>
	</thead>

	<tbody>
		{#each records as record (record.id)}
			<tr>
				<td class="px-3 text-center align-middle">
					<EntityListSelectionCheckbox
						checked={isSelected(record.id)}
						ariaLabel={`Select ${record.title || record.id}`}
						onChange={(checked) => onToggleRecord(record.id, checked)}
					/>
				</td>
				<td class="align-middle">
					<div class="d-flex align-items-center gap-2">
						{#if showMediaPreview}
							{#key record.media?.[0] ?? ''}
								<EntityListMediaPreview media={record.media ?? []} />
							{/key}
						{/if}
						<button
							onclick={(event) => {
								event.preventDefault();
								onOpen(record);
							}}
							class="btn btn-link p-0 d-block w-100 text-start text-dark text-decoration-none text-break"
						>
							{formatValue(record.title || record.id, 'title')}
						</button>
					</div>
				</td>
				<td class="align-middle">{formatValue(record.linkedEventsCount, 'linkedEventsCount')}</td>
				<td class="align-middle text-break">{formatValue(record.collection, 'collection')}</td>
				<td class="align-middle text-break">{formatValue(record.inventoryNumber, 'inventoryNumber')}</td>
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