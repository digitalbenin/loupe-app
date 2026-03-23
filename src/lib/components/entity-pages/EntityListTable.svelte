<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let { records = [], listColumns = [], labelFor, formatValue, onOpen, onDelete } = $props();
</script>

<div class="card border-secondary-subtle">
	<div class="card-body table-responsive">
		<table class="table align-middle mb-0">
			<thead>
				<tr>
					{#each listColumns as column (column)}
						<th>{labelFor(column)}</th>
					{/each}
					<th class="text-end">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each records as record (record.id)}
					<tr>
						{#each listColumns as column (column)}
							<td>{formatValue(record[column])}</td>
						{/each}
						<td class="text-end text-nowrap">
							<div class="d-inline-flex gap-2">
								<BaseButton
									class="btn btn-sm btn-outline-primary"
									icon="box-arrow-up-right"
									text="Open"
									onClick={() => onOpen(record)}
								/>
								<BaseButton
									class="btn btn-sm btn-danger"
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