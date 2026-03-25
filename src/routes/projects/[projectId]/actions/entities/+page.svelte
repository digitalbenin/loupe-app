<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/entity-pages/EntityPageHeader.svelte';
	import { importObjectRecords } from '$lib/entities/actions.js';
	import { parseObjectImportCsv } from '$lib/utils/object-import.js';

	let { data } = $props();

	const stepLabels = ['Upload CSV', 'Review'];

	let currentStep = $state(0);
	let selectedFile = $state(null);
	let parseResult = $state(null);
	let parseError = $state('');
	let importError = $state('');
	let importSuccess = $state(null);
	let parsing = $state(false);
	let importing = $state(false);

	const canImportObjects = $derived(
		Boolean(parseResult?.records?.length) && !parseError
	);

	function handleFileChange(event) {
		selectedFile = event.currentTarget.files?.[0] ?? null;
		parseResult = null;
		parseError = '';
		importError = '';
		importSuccess = null;
	}

	async function handlePreview() {
		if (!selectedFile) {
			parseError = 'Choose a CSV file before continuing.';
			return;
		}

		parsing = true;
		parseError = '';
		importError = '';
		importSuccess = null;

		try {
			const source = await selectedFile.text();
			parseResult = parseObjectImportCsv(source);
			currentStep = 1;
		} catch (error) {
			parseResult = null;
			parseError = error instanceof Error ? error.message : String(error);
			currentStep = 1;
		} finally {
			parsing = false;
		}
	}

	function goToUploadStep() {
		currentStep = 0;
		importError = '';
		importSuccess = null;
	}

	function resetImportFlow() {
		currentStep = 0;
		selectedFile = null;
		parseResult = null;
		parseError = '';
		importError = '';
		importSuccess = null;
	}

	async function handleImport() {
		if (!parseResult?.records?.length) {
			importError = 'No parsed objects are available to import.';
			return;
		}

		importing = true;
		importError = '';
		importSuccess = null;

		try {
			const importedRecords = await importObjectRecords(data.projectId, parseResult.records);
			importSuccess = {
				count: importedRecords.length
			};
			await invalidateAll();
		} catch (error) {
			importError = error instanceof Error ? error.message : String(error);
		} finally {
			importing = false;
		}
	}

	function getMetadataEntries(metadata) {
		return Object.entries(metadata ?? {});
	}

	function formatImportMedia(values) {
		return values?.length ? values.join('; ') : '—';
	}
</script>

<svelte:head>
	<title>Import Objects</title>
</svelte:head>

<EntityPageHeader title="Import Objects" icon="boxes">

</EntityPageHeader>

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-3">
		<div class="d-flex flex-wrap gap-2 mb-3">
			{#each stepLabels as label, index (label)}
				<div class={`rounded-pill px-3 py-2 small fw-semibold ${index === currentStep ? 'bg-primary text-white' : 'bg-body-tertiary text-body-secondary'}`}>
					{index + 1}. {label}
				</div>
			{/each}
		</div>

		{#if currentStep === 0}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">Prepare the CSV</h2>
					<p class="mb-2 text-body-secondary">
						Use one row per object. The CSV must include every standard object column.
						Additional columns are stored as custom metadata.
					</p>
					<ul class="mb-0 text-body-secondary ps-3">
						<li>Required columns: {data.importDefinition.requiredFields.join(', ')}</li>
						<li>{data.importDefinition.mediaHelp}</li>
					</ul>
				</div>

				<div class="bg-body-tertiary rounded p-3 border border-secondary-subtle">
					<p class="mb-2 fw-semibold">Sample header</p>
					<code>{data.importDefinition.sampleHeader}</code>
				</div>

				<div class="d-flex flex-column gap-2">
					<label class="form-label fw-semibold mb-0" for="objects-import-file">CSV file</label>
					<input
						id="objects-import-file"
						class="form-control"
						type="file"
						accept=".csv,text/csv"
						onchange={handleFileChange}
					/>
					{#if selectedFile}
						<p class="mb-0 small text-body-secondary">Selected file: {selectedFile.name}</p>
					{/if}
				</div>

				{#if parseError}
					<div class="alert alert-danger mb-0">{parseError}</div>
				{/if}

				<div class="d-flex justify-content-end">
					<BaseButton
						class="btn btn-sm btn-primary"
						icon="file-earmark-arrow-up"
						text={parsing ? 'Reading CSV...' : 'Preview objects'}
						onClick={handlePreview}
						disabled={parsing}
						loading={parsing}
					/>
				</div>
			</div>
		{:else if currentStep === 1}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">Review the parsed objects</h2>
					<p class="mb-0 text-body-secondary">
						Check the mapped fields, then import the objects directly from this step.
					</p>
				</div>

				{#if parseError}
					<div class="alert alert-danger mb-0">{parseError}</div>
				{:else}
					<div class="d-flex flex-wrap gap-3 small text-body-secondary">
						<span><strong>{parseResult.records.length}</strong> objects ready</span>
						<span><strong>{parseResult.customFields.length}</strong> custom fields</span>
					</div>

					{#if parseResult.rowErrors.length}
						<div class="alert alert-warning mb-0">
							<strong>Rows skipped:</strong>
							<ul class="mb-0 ps-3">
								{#each parseResult.rowErrors as rowError (rowError)}
									<li>{rowError}</li>
								{/each}
							</ul>
						</div>
					{/if}

					<div class="table-responsive border border-secondary-subtle rounded">
						<table class="table align-middle mb-0">
							<thead>
								<tr>
									
									<th>Title</th>
									<th>Inventory Number</th>
									<th>Link</th>
									<th>Import Media</th>
									<th>Custom Data</th>
								</tr>
							</thead>
							<tbody>
								{#each parseResult.records as record (record.rowNumber)}
									<tr>
										
										<td>{record.title}</td>
										<td>{record.inventoryNumber || '—'}</td>
										<td>{record.link || '—'}</td>
										<td>{formatImportMedia(record.importMedia)}</td>
										<td>
											<div class="d-flex flex-column gap-1">
												{#each getMetadataEntries(record.metadata) as [key, value] (`${record.rowNumber}-${key}`)}
													<div><b>{key}:</b> {value}</div>
												{:else}
													<div>—</div>
												{/each}
											</div>
										</td>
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
							Imported {importSuccess.count} objects successfully.
						</div>
					{/if}
				{/if}

				<div class="d-flex justify-content-between gap-2">
					<BaseButton
						class="btn btn-sm btn-outline-secondary"
						icon="arrow-left"
						text="Back"
						onClick={goToUploadStep}
					/>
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
								text="Open objects"
								onClick={() => goto(resolve(`/projects/${data.projectId}/objects`))}
							/>
						{:else}
							<BaseButton
								class="btn btn-sm btn-primary"
								icon="database-add"
								text={importing ? 'Importing...' : 'Import objects'}
								onClick={handleImport}
								disabled={!canImportObjects || importing}
								loading={importing}
							/>
						{/if}
					</div>
				</div>
			</div>
		{/if}
	</div>
</section>