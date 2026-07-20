<script>
	import { IconThumbUp, IconThumbDown } from '@tabler/icons-svelte';

	import FileThumbnail from '$lib/components/media-import/FileThumbnail.svelte';

	let {
		entityDefinition = null,
		actors = [],
		analysis = null,
		analyzeError = '',
		importing = false,
		importError = '',
		importSuccess = null
	} = $props();

	const entityLabel = $derived(entityDefinition?.label?.toLowerCase() ?? 'records');
	const entitySingular = $derived(entityDefinition?.singular?.toLowerCase() ?? 'record');

	const allRows = $derived(buildRows(analysis));
	const matchedCount = $derived(allRows.filter((r) => r.status === 'matched').length);
	const totalCount = $derived(allRows.length);

	function buildRows(analysis) {
		const rows = [];
		for (const entry of analysis?.readyRecords ?? []) {
			for (const item of entry.files) {
				rows.push({
					key: `matched-${entry.record.id}-${item.file.name}`,
					file: item.file,
					record: entry.record,
					status: 'matched'
				});
			}
		}
		for (const item of analysis?.droppedFiles ?? []) {
			rows.push({
				key: `dropped-${item.file.name}`,
				file: item.file,
				record: null,
				status: 'dropped'
			});
		}
		return rows;
	}

	function getRecordIdentifier(record) {
		return record?.inventoryNumber || record?.id || '';
	}

	function getRecordTitle(record) {
		return record?.title || record?.name || 'Untitled record';
	}

	function getOwnerName(record) {
		if (!record?.ownerId) return '-';
		const actor = actors.find((a) => a.id === record.ownerId);
		return actor?.name || actor?.title || record.ownerId;
	}
</script>

<div class="bg-white rounded-lg p-4 d-flex flex-column gap-4">
	<div>
		<h3 class="h3 mb-1">Review matched {entityLabel}</h3>
		<p class="mb-0 text-body-secondary">
			Assets are grouped by {entitySingular} so you can confirm each match before import.
		</p>
	</div>

	{#if analyzeError}
		<div class="alert alert-danger mb-0">{analyzeError}</div>
	{:else if analysis}
		<div class="d-flex flex-column gap-3">
			<p class="mb-0 fw-semibold small">Matched {entityLabel} ({matchedCount}/{totalCount})</p>

			<div class="d-flex flex-column">
				<!-- Table header -->
				<div
					class="d-flex gap-3 align-items-center border-bottom py-2 text-body-secondary small fw-semibold"
					style="padding-left: 48px;"
				>
					<div class="flex-shrink-0" style="width: 280px;">Media file</div>
					<div class="flex-shrink-0" style="width: 200px;">Matched object id</div>
					<div class="flex-shrink-0" style="width: 200px;">Owner</div>
				</div>

				<!-- Table rows -->
				{#each allRows as row (row.key)}
					<div class="d-flex gap-3 align-items-center py-2 border-bottom border-secondary-subtle">
						<!-- Status icon -->
						<div class="flex-shrink-0 d-flex justify-content-center" style="width: 24px;">
							{#if row.status === 'matched'}
								<IconThumbUp size={20} stroke={2} class="text-success" />
							{:else}
								<IconThumbDown size={20} stroke={2} class="text-warning" />
							{/if}
						</div>

						<!-- Media file: thumbnail + name -->
						<div class="flex-shrink-0 d-flex align-items-center gap-2" style="width: 280px;">
							<div
								class="border overflow-hidden flex-shrink-0 bg-body-tertiary"
								style="width: 59px; height: 59px;"
							>
								<FileThumbnail file={row.file} />
							</div>
							<span class="fw-semibold small text-truncate" title={row.file.name}>
								{row.file.name}
							</span>
						</div>

						<!-- Matched object id -->
						<div class="flex-shrink-0" style="width: 200px;">
							{#if row.status === 'matched'}
								<span class="fw-semibold small">{getRecordIdentifier(row.record)}</span>
							{:else}
								<span class="small text-body-secondary">Not matched</span>
							{/if}
						</div>

						<!-- Owner -->
						<div class="flex-shrink-0" style="width: 200px;">
							{#if row.status === 'matched'}
								<span class="small text-truncate" title={getOwnerName(row.record)}>
									{getOwnerName(row.record)}
								</span>
							{:else}
								<span class="small text-body-secondary">-</span>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>

		{#if importError}
			<div class="alert alert-danger mb-0">{importError}</div>
		{/if}

		{#if importSuccess}
			<div class="alert alert-success mb-0">
				<div>Imported {importSuccess.files} assets across {importSuccess.records} records.</div>
			</div>
		{/if}
	{/if}
</div>
