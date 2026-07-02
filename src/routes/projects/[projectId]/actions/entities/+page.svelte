<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/entity-pages/EntityPageHeader.svelte';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
	import { parseEntityImportCsv, importEntityRecords } from '$lib/services/object-import.js';

	let { data } = $props();

	const stepLabels = ['Choose entity', 'Upload CSV', 'Review'];

	let currentStep = $state(0);
	let selectedEntity = $state('');
	let selectedFile = $state(null);
	let parseResult = $state(null);
	let parseError = $state('');
	let importError = $state('');
	let importSuccess = $state(null);
	let parsing = $state(false);
	let importing = $state(false);

	const selectedImportDefinition = $derived(
		selectedEntity ? data.importDefinitions[selectedEntity] : null
	);
	const canImportEntities = $derived(
		Boolean(selectedEntity && parseResult?.records?.length) && !parseError
	);

	function resetImportResults() {
		parseResult = null;
		parseError = '';
		importError = '';
		importSuccess = null;
	}

	function handleSelectEntity(entity) {
		selectedEntity = entity;
		selectedFile = null;
		resetImportResults();
		currentStep = 1;
	}

	function handleFileChange(event) {
		selectedFile = event.currentTarget.files?.[0] ?? null;
		resetImportResults();
	}

	async function handlePreview() {
		if (!selectedEntity) {
			parseError = 'Choose which entity you want to import first.';
			return;
		}

		if (!selectedFile) {
			parseError = 'Choose a CSV file before continuing.';
			return;
		}

		parsing = true;
		resetImportResults();

		try {
			const source = await selectedFile.text();
			parseResult = parseEntityImportCsv(selectedEntity, source);
			currentStep = 2;
		} catch (error) {
			parseResult = null;
			parseError = error instanceof Error ? error.message : String(error);
			currentStep = 2;
		} finally {
			parsing = false;
		}
	}

	function goToEntityStep() {
		currentStep = 0;
		selectedEntity = '';
		selectedFile = null;
		resetImportResults();
	}

	function goToUploadStep() {
		currentStep = 1;
		importError = '';
		importSuccess = null;
	}

	function resetImportFlow() {
		currentStep = 0;
		selectedEntity = '';
		selectedFile = null;
		resetImportResults();
	}

	async function handleImport() {
		if (!selectedEntity || !parseResult?.records?.length) {
			importError = 'No parsed entities are available to import.';
			return;
		}

		importing = true;
		importError = '';
		importSuccess = null;

		try {
			const importedRecords = await importEntityRecords(
				data.projectId,
				selectedEntity,
				parseResult.records
			);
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

	function formatPreviewValue(record, column) {
		const value = record?.[column];

		if (column === 'importMedia') {
			return Array.isArray(value) && value.length ? value.join('; ') : '—';
		}

		if (column === 'links') {
			return Array.isArray(value) && value.length ? value.join(' | ') : '—';
		}

		if (value == null || value === '') {
			return '—';
		}

		return value;
	}
</script>

<svelte:head>
	<title>Import Entities</title>
</svelte:head>

<EntityPageHeader title="Import Entities" icon="boxes"></EntityPageHeader>

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-3">
		<div class="d-flex flex-wrap gap-2 mb-3">
			{#each stepLabels as label, index (label)}
				<div
					class={`rounded-pill px-3 py-2 small fw-semibold ${index === currentStep ? 'bg-primary text-white' : 'bg-body-tertiary text-body-secondary'}`}
				>
					{index + 1}. {label}
				</div>
			{/each}
		</div>

		{#if currentStep === 0}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">Choose what this CSV contains</h2>
					<p class="mb-0 text-body-secondary">
						Start by choosing whether this batch imports objects, actors, events, or references.
					</p>
				</div>

				<div class="d-flex flex-row justify-content-start flex-wrap gap-2">
					{#each data.importEntities as entity (entity)}
						<BaseButton
							type="button"
							class="btn btn-outline-primary"
							text={data.importDefinitions[entity].label}
							icon={ENTITY_CONFIG[entity].icon}
							onclick={() => handleSelectEntity(entity)}
						/>
					{/each}
				</div>
			</div>
		{:else if currentStep === 1}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">
						Prepare the CSV for {selectedImportDefinition?.label?.toLowerCase()}
					</h2>
					<ul class="mb-0 text-body-secondary ps-3">
						{#each selectedImportDefinition?.notes ?? [] as note (note)}
							<li>{note}</li>
						{/each}
					</ul>
				</div>

				<div
					class="bg-body-tertiary rounded p-3 border border-secondary-subtle d-flex flex-column gap-2"
				>
					<div>
						<p class="mb-2 fw-semibold">Sample header</p>
						<code>{selectedImportDefinition?.sampleHeader}</code>
					</div>
					{#if selectedImportDefinition?.allowedValues?.length}
						<div>
							<p class="mb-2 fw-semibold">Allowed values</p>
							<div class="small text-body-secondary">
								{selectedImportDefinition.allowedValues.join(', ')}
							</div>
						</div>
					{/if}
				</div>

				<div class="d-flex flex-column gap-2">
					<label class="form-label fw-semibold mb-0" for="entities-import-file">CSV file</label>
					<input
						id="entities-import-file"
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

				<div class="d-flex justify-content-between gap-2 flex-wrap">
					<BaseButton
						class="btn btn-sm btn-outline-secondary"
						icon="arrow-left"
						text="Change entity"
						onClick={goToEntityStep}
					/>
					<BaseButton
						class="btn btn-sm btn-primary"
						icon="file-earmark-arrow-up"
						text={parsing
							? 'Reading CSV...'
							: `Preview ${selectedImportDefinition?.label?.toLowerCase()}`}
						onClick={handlePreview}
						disabled={parsing}
						loading={parsing}
					/>
				</div>
			</div>
		{:else if currentStep === 2}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">
						Review the parsed {selectedImportDefinition?.label?.toLowerCase()}
					</h2>
					<p class="mb-0 text-body-secondary">
						Check the mapped fields, then import the {selectedImportDefinition?.label?.toLowerCase()}
						directly from this step.
					</p>
				</div>

				{#if parseError}
					<div class="alert alert-danger mb-0">{parseError}</div>
				{:else}
					<div class="d-flex flex-wrap gap-3 small text-body-secondary">
						<span
							><strong>{parseResult.records.length}</strong>
							{selectedImportDefinition?.label?.toLowerCase()} ready</span
						>
						{#if parseResult.customFields.length}
							<span><strong>{parseResult.customFields.length}</strong> custom fields</span>
						{/if}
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
									{#each parseResult.previewColumns as column (column)}
										<th>{selectedImportDefinition?.fieldLabels?.[column] ?? column}</th>
									{/each}
								</tr>
							</thead>
							<tbody>
								{#each parseResult.records as record (record.rowNumber)}
									<tr>
										{#each parseResult.previewColumns as column (column)}
											<td>
												{#if column === 'metadata'}
													<div class="d-flex flex-column gap-1">
														{#each getMetadataEntries(record.metadata) as [key, value] (`${record.rowNumber}-${key}`)}
															<div><b>{key}:</b> {value}</div>
														{:else}
															<div>—</div>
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
							{selectedImportDefinition?.label?.toLowerCase()} successfully.
						</div>
					{/if}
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
								text={`Open ${selectedImportDefinition?.label?.toLowerCase()}`}
								onClick={() => goto(resolve(`/projects/${data.projectId}/${selectedEntity}`))}
							/>
						{:else}
							<BaseButton
								class="btn btn-sm btn-primary"
								icon="database-add"
								text={importing
									? 'Importing...'
									: `Import ${selectedImportDefinition?.label?.toLowerCase()}`}
								onClick={handleImport}
								disabled={!canImportEntities || importing}
								loading={importing}
							/>
						{/if}
					</div>
				</div>
			</div>
		{/if}
	</div>
</section>
