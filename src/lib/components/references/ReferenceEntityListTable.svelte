<script>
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

	const SELECT_COLUMN_WIDTH = '2.5rem';
	const VARIABLE_WIDTH = `calc(100% - ${SELECT_COLUMN_WIDTH})`;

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
		<col style={`width: calc(${VARIABLE_WIDTH} * 0.38);`} />
		<col style={`width: calc(${VARIABLE_WIDTH} * 0.32);`} />
		<col style={`width: calc(${VARIABLE_WIDTH} * 0.22);`} />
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
			<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('title')}</th>
			<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('link')}</th>
			<th class="py-2 fw-semibold small text-body-secondary text-start">{labelFor('updatedAt')}</th>
		</tr>
	</thead>

	<tbody>
		{#each records as record (record.id)}
			<tr class="border-top border-secondary-subtle">
				<td class="px-2 py-2 text-center align-middle">
					<EntityListSelectionCheckbox
						checked={isSelected(record.id)}
						ariaLabel={`Select ${record.title || record.id}`}
						onChange={(checked) => onToggleRecord(record.id, checked)}
					/>
				</td>
				<td class="py-2 align-middle">
					<div class="d-flex align-items-center gap-2">
						{#if showMediaPreview}
							{#key getMediaUrl(record.media?.[0])}
								<EntityListMediaPreview media={record.media ?? []} size={80} />
							{/key}
						{/if}
						<button
							onclick={(event) => {
								event.preventDefault();
								onOpen(record);
							}}
							class="btn btn-link p-0 d-block w-100 text-start text-dark text-decoration-none text-break fw-semibold small"
						>
							{formatValue(record.title || record.id, 'title')}
						</button>
					</div>
				</td>
				<td class="py-2 align-middle text-break small text-body-secondary"
					>{formatValue(record.link, 'link')}</td
				>
				<td class="py-2 align-middle text-break small text-body-secondary"
					>{formatValue(record.updatedAt, 'updatedAt')}</td
				>
			</tr>
		{/each}
	</tbody>
</table>
