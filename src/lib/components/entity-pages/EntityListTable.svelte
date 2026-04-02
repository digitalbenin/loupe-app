<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityListMediaPreview from './EntityListMediaPreview.svelte';
	import EntityListSelectionCheckbox from './EntityListSelectionCheckbox.svelte';

	let {
		records = [],
		listColumns = [],
		labelFor,
		formatValue,
		titleField,
		showMediaPreview = false,
		selectedIds = [],
		allSelected = false,
		someSelected = false,
		onToggleRecord = () => {},
		onToggleAll = () => {},
		onOpen,
		onDelete
	} = $props();

	function isSelected(recordId) {
		return selectedIds.includes(recordId);
	}
</script>

<div class="card border-secondary-subtle">
	<div class="card-body table-responsive">
		<table class="table align-middle mb-0">
			<thead>
				<tr>
					<th class="text-center" style="width: 1%">
						<EntityListSelectionCheckbox
							checked={allSelected}
							indeterminate={someSelected}
							ariaLabel="Select all rows"
							disabled={!records.length}
							onChange={onToggleAll}
						/>
					</th>
					{#each listColumns as column (column)}
						<th style={column === titleField ? 'width: 40%; max-width: 40%' : ''}>{labelFor(column)}</th>
					{/each}
					<th class="text-end">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each records as record (record.id)}
					<tr>
						<td class="text-center">
							<EntityListSelectionCheckbox
								checked={isSelected(record.id)}
								ariaLabel={`Select ${record[titleField] || record.id}`}
								onChange={(checked) => onToggleRecord(record.id, checked)}
							/>
						</td>
						{#each listColumns as column (column)}
							<td style={column === titleField ? 'width: 40%; max-width: 40%' : ''}>
								{#if column === titleField}
									<div class="d-flex align-items-center gap-2">
										{#if showMediaPreview}
											{#key record.media?.[0] ?? ''}
												<EntityListMediaPreview media={record.media ?? []} />
											{/key}
										{/if}
										<button onclick={(e) => { e.preventDefault(); onOpen(record); }} class="text-start btn btn-link text-dark">{formatValue(record[column] || record.id, column)}</button>
									</div>
								{:else}
									{formatValue(record[column], column)}
								{/if}
							</td>
						{/each}
						<td class="text-end text-nowrap">
							<div class="d-inline-flex gap-2">
								<BaseButton
									class="btn btn-sm btn-outline-danger"
									icon="trash"
									text="Delete"
									onClick={() => onDelete(record)}
								/>
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>