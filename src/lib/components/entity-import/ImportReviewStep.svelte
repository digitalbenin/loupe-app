<script>
	import { importEntityRecords } from '$lib/services/object-import.js';

	let {
		projectId,
		definition = null,
		parseResult = null,
		onImportSuccess = () => {},
		onImportError = () => {},
		importTrigger = $bindable(null),
		importing = $bindable(false),
		importSuccess = $bindable(null),
		importError = $bindable('')
	} = $props();

	const entityLabel = $derived(definition?.label?.toLowerCase() ?? '');
	const canImport = $derived(Boolean(parseResult?.records?.length));
	const records = $derived(parseResult?.records ?? []);
	const previewColumns = $derived(parseResult?.previewColumns ?? []);
	const rowErrors = $derived(parseResult?.rowErrors ?? []);
	const customFields = $derived(parseResult?.customFields ?? []);

	function getMetadataEntries(metadata) {
		return Object.entries(metadata ?? {});
	}

	function formatPreviewValue(record, column) {
		const value = record?.[column];

		if (column === 'importMedia') {
			return Array.isArray(value) && value.length ? value.join('; ') : '\u2014';
		}

		if (column === 'links') {
			return Array.isArray(value) && value.length ? value.join(' | ') : '\u2014';
		}

		if (value == null || value === '') {
			return '\u2014';
		}

		return value;
	}

	async function handleImport() {
		if (!canImport) {
			importError = 'No parsed entities are available to import.';
			onImportError(importError);
			return;
		}

		importing = true;
		importError = '';
		importSuccess = null;

		try {
			const importedRecords = await importEntityRecords(
				projectId,
				parseResult.entity ?? '',
				records
			);
			importSuccess = { count: importedRecords.length };
			onImportSuccess(importedRecords);
		} catch (error) {
			importError = error instanceof Error ? error.message : String(error);
			onImportError(importError);
		} finally {
			importing = false;
		}
	}

	importTrigger = handleImport;
</script>

<div class="d-flex flex-column gap-3">
	<div class="d-flex flex-column gap-2">
		<h3
			class="h3 mb-0"
			style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
		>
			Review the parsed {entityLabel}
		</h3>
		<p class="text-secondary mb-0">
			Check the mapped fields, then import the {entityLabel} directly from this step.
		</p>
	</div>

	<div class="d-flex flex-wrap gap-3 small text-body-secondary">
		<span>{records.length} {entityLabel} ready</span>
		{#if customFields.length}
			<span>({customFields.length} custom {customFields.length === 1 ? 'field' : 'fields'})</span>
		{/if}
	</div>

	{#if rowErrors.length}
		<div class="alert alert-warning mb-0">
			<strong>Rows skipped:</strong>
			<ul class="mb-0 ps-3">
				{#each rowErrors as rowError (rowError)}
					<li>{rowError}</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div class="table-responsive border rounded">
		<table class="table align-middle mb-0">
			<thead>
				<tr>
					{#each previewColumns as column (column)}
						<th>{definition?.fieldLabels?.[column] ?? column}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each records as record (record.rowNumber)}
					<tr>
						{#each previewColumns as column (column)}
							<td>
								{#if column === 'metadata'}
									<div class="d-flex flex-column gap-1">
										{#each getMetadataEntries(record.metadata) as [key, value] (`${record.rowNumber}-${key}`)}
											<div><b>{key}:</b> {value}</div>
										{:else}
											<div>\u2014</div>
										{/each}
									</div>
								{:else}
									{formatPreviewValue(record, column)}
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	{#if importError}
		<div class="alert alert-danger mb-0">{importError}</div>
	{/if}

	{#if importSuccess}
		<div class="alert alert-success mb-0">
			Imported {importSuccess.count} {entityLabel} successfully.
		</div>
	{/if}
</div>
