<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';
	import EntityListSelectionCheckbox from '$lib/components/shared/EntityListSelectionCheckbox.svelte';
	import { getMediaUrl } from '$lib/services/assets.js';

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
	const ACTIONS_COLUMN_WIDTH = '7.5rem';
	const VARIABLE_WIDTH = `calc(100% - ${SELECT_COLUMN_WIDTH} - ${ACTIONS_COLUMN_WIDTH})`;

	function isSelected(recordId) {
		return selectedIds.includes(recordId);
	}
</script>

<table class="table align-middle mb-0" style="width: 100%; table-layout: fixed;">
	<colgroup>
		<col style={`width: ${SELECT_COLUMN_WIDTH};`} />
		<col style={`width: calc(${VARIABLE_WIDTH} * 0.46);`} />
		<col style={`width: calc(${VARIABLE_WIDTH} * 0.32);`} />
		<col style={`width: calc(${VARIABLE_WIDTH} * 0.22);`} />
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
			<th scope="col" class="text-start text-nowrap">{labelFor('link')}</th>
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
						ariaLabel={`Select ${record.title || record.id}`}
						onChange={(checked) => onToggleRecord(record.id, checked)}
					/>
				</td>
				<td class="align-middle">
					<div class="d-flex align-items-center gap-2">
						{#if showMediaPreview}
							{#key getMediaUrl(record.media?.[0])}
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
				<td class="align-middle text-break">{formatValue(record.link, 'link')}</td>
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
