<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { importEntityRecords } from '$lib/services/object-import.js';

	let {
		projectId,
		definition = null,
		parseResult = null,
		goToUploadStep = () => {},
		goToEntityStep = () => {},
		resetImportFlow = () => {}
	} = $props();

	let importing = $state(false);
	let importError = $state('');
	let importSuccess = $state(null);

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
			await invalidateAll();
		} catch (error) {
			importError = error instanceof Error ? error.message : String(error);
		} finally {
			importing = false;
		}
	}

	function handleOpenList() {
		goto(resolve(`/projects/${projectId}/${parseResult.entity}`));
	}
</script>

<div class="d-flex flex-column gap-3">
	<div>
		<h2 class="h4 mb-2">Review the parsed {entityLabel}</h2>
		<p class="mb-0 text-body-secondary">
			Check the mapped fields, then import the {entityLabel} directly from this step.
		</p>
	</div>

	<div class="d-flex flex-wrap gap-3 small text-body-secondary">
		<span><strong>{records.length}</strong> {entityLabel} ready</span>
		{#if customFields.length}
			<span><strong>{customFields.length}</strong> custom fields</span>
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

	<div class="table-responsive border border-secondary-subtle rounded">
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
			Imported {importSuccess.count}
			{entityLabel} successfully.
		</div>
	{/if}

	<div class="d-flex justify-content-between gap-2 flex-wrap">
		<div class="d-flex gap-2 flex-wrap">
			<BaseButton
				class="btn btn-sm btn-outline-secondary"
				icon="arrow-left"
				text="Back"
				onClick={goToUploadStep}
			/>
			<BaseButton
				class="btn btn-sm btn-outline-secondary"
				icon="boxes"
				text="Change entity"
				onClick={goToEntityStep}
			/>
		</div>
		<div class="d-flex gap-2 flex-wrap justify-content-end">
			{#if importSuccess}
				<BaseButton
					class="btn btn-sm btn-outline-secondary"
					icon="arrow-counterclockwise"
					text="Process another file"
					onClick={resetImportFlow}
				/>
				<BaseButton
					class="btn btn-sm btn-primary"
					icon="list-ul"
					text={`Open ${entityLabel}`}
					onClick={handleOpenList}
				/>
			{:else}
				<BaseButton
					class="btn btn-sm btn-primary"
					icon="database-add"
					text={importing ? 'Importing...' : `Import ${entityLabel}`}
					onClick={handleImport}
					disabled={!canImport || importing}
					loading={importing}
				/>
			{/if}
		</div>
	</div>
</div>
