<script>
	import { tick } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/entity-pages/EntityPageHeader.svelte';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
	import {
		analyzeEntityMediaImport,
		importEntityMediaRecords,
		MEDIA_IMPORT_ENTITIES
	} from '$lib/services/media-import.js';

	let { data } = $props();

	const stepLabels = ['Choose entity', 'Select assets', 'Review and import'];

	let currentStep = $state(0);
	let selectedEntity = $state('');
	let selectedFiles = $state([]);
	let analysis = $state(null);
	let analyzeError = $state('');
	let importError = $state('');
	let importSuccess = $state(null);
	let analyzing = $state(false);
	let importing = $state(false);
	let importProgress = $state({
		completedFiles: 0,
		totalFiles: 0,
		currentFileName: null,
		recordTitle: null,
		currentEntity: null
	});

	const entityStatuses = $derived(
		MEDIA_IMPORT_ENTITIES.map((entity) => ({
			entity,
			label: ENTITY_CONFIG[entity].label,
			singular: ENTITY_CONFIG[entity].singular,
			icon: ENTITY_CONFIG[entity].icon,
			count: data.recordsByEntity[entity]?.length ?? 0,
			error: data.errorsByEntity[entity] ?? ''
		}))
	);
	const loadErrors = $derived(entityStatuses.filter((entry) => entry.error));
	const hasSelectableEntities = $derived(
		entityStatuses.some((entry) => !entry.error && entry.count > 0)
	);
	const selectedEntityStatus = $derived(
		entityStatuses.find((entry) => entry.entity === selectedEntity) ?? null
	);
	const selectedEntityDefinition = $derived(selectedEntity ? ENTITY_CONFIG[selectedEntity] : null);
	const selectedEntityError = $derived(selectedEntityStatus?.error ?? '');
	const selectedEntityRecordCount = $derived(
		selectedEntityStatus?.error ? 0 : (selectedEntityStatus?.count ?? 0)
	);
	const groupedMatches = $derived(buildRecordGroups(analysis));
	const canContinueToConfirmation = $derived(Boolean(analysis?.readyFileCount) && !analyzeError);
	const importProgressPercent = $derived(
		importProgress.totalFiles
			? Math.min(100, Math.round((importProgress.completedFiles / importProgress.totalFiles) * 100))
			: 0
	);

	function getRecordLabel(record) {
		return record?.title || record?.name || record?.id || 'Untitled record';
	}

	function getRecordSecondaryLabel(entity, record) {
		if (!record) {
			return '';
		}

		if (entity === 'objects' && record.inventoryNumber) {
			return `Inventory number: ${record.inventoryNumber}`;
		}

		return `ID: ${record.id}`;
	}

	function buildRecordGroups(entityAnalysis) {
		return (
			entityAnalysis?.readyRecords?.map((entry) => ({
				key: `record-${entry.record.id}`,
				record: entry.record,
				recordLabel: getRecordLabel(entry.record),
				files: entry.files.map((item, index) => ({
					key: `file-${entry.record.id}-${item.file.name}-${index}`,
					file: item.file,
					matchedBy: item.matchedBy
				}))
			})) ?? []
		);
	}

	function getMatchedByLabel(matchedBy) {
		const primaryMatch = matchedBy?.[0];

		if (!primaryMatch) {
			return '';
		}

		if (primaryMatch.type === 'inventoryNumber') {
			return `Inventory number: ${primaryMatch.value}`;
		}

		if (primaryMatch.type === 'title') {
			return `Title: ${primaryMatch.value}`;
		}

		return `Import media: ${primaryMatch.value}`;
	}

	function getEntityMatchDescription(entity) {
		if (entity === 'objects') {
			return 'Choose multiple files or an entire folder. Each asset is matched against objects using inventory numbers and CSV import media identifiers.';
		}

		if (entity === 'references') {
			return 'Choose multiple files or an entire folder. Each asset is matched against references using titles and CSV import media identifiers.';
		}

		return 'Choose multiple files or an entire folder to preview the matched media.';
	}

	function resetResults() {
		analysis = null;
		analyzeError = '';
		importError = '';
		importSuccess = null;
		importProgress = {
			completedFiles: 0,
			totalFiles: 0,
			currentFileName: null,
			recordTitle: null,
			currentEntity: null
		};
	}

	function handleSelectEntity(entity) {
		const status = entityStatuses.find((entry) => entry.entity === entity);

		if (!status || status.error || status.count === 0) {
			return;
		}

		selectedEntity = entity;
		selectedFiles = [];
		resetResults();
		currentStep = 1;
	}

	function handleSelection(event) {
		selectedFiles = Array.from(event.currentTarget.files ?? []);
		resetResults();
		currentStep = 1;
	}

	function openPicker(id) {
		document.getElementById(id)?.click();
	}

	async function handleAnalyze() {
		if (!selectedEntity) {
			analyzeError = 'Choose which entity these assets belong to first.';
			return;
		}

		if (!selectedFiles.length) {
			analyzeError = 'Select one or more files or a folder before continuing.';
			return;
		}

		if (selectedEntityError) {
			analyzeError = selectedEntityError;
			return;
		}

		if (!selectedEntityRecordCount) {
			analyzeError = `No ${selectedEntityDefinition?.label?.toLowerCase() ?? 'records'} are available in this project.`;
			return;
		}

		analyzing = true;
		analyzeError = '';
		importError = '';

		try {
			const nextAnalysis = analyzeEntityMediaImport(
				selectedEntity,
				selectedFiles,
				data.recordsByEntity[selectedEntity] ?? []
			);
			analysis = nextAnalysis;
			currentStep = 2;
		} catch (error) {
			analysis = null;
			analyzeError = error instanceof Error ? error.message : String(error);
			currentStep = 2;
		} finally {
			analyzing = false;
		}
	}

	function goToEntityStep() {
		currentStep = 0;
		selectedEntity = '';
		selectedFiles = [];
		resetResults();
	}

	function goToSelectionStep() {
		currentStep = 1;
		importError = '';
		importSuccess = null;
	}

	async function scrollToImportProgress() {
		await tick();
		document.getElementById('media-import-progress')?.scrollIntoView({
			behavior: 'smooth',
			block: 'end'
		});
	}

	async function handleImport() {
		if (!selectedEntity || !analysis?.readyFileCount) {
			importError = 'No matched assets are ready to import.';
			return;
		}

		importing = true;
		importError = '';
		importSuccess = null;

		try {
			const assignments =
				analysis.readyRecords?.map((entry) => ({
					recordId: entry.record.id,
					recordTitle: getRecordLabel(entry.record),
					currentMedia: entry.record.media ?? [],
					files: entry.files.map((item) => item.file)
				})) ?? [];
			const totalFiles = assignments.reduce((sum, entry) => sum + entry.files.length, 0);

			importProgress = {
				completedFiles: 0,
				totalFiles,
				currentFileName: null,
				recordTitle: null,
				currentEntity: selectedEntity
			};
			await scrollToImportProgress();

			const result = await importEntityMediaRecords(data.projectId, selectedEntity, assignments, {
				onProgress: ({ completedFiles, currentFileName, recordTitle }) => {
					importProgress = {
						completedFiles,
						totalFiles,
						currentFileName,
						recordTitle,
						currentEntity: selectedEntity
					};
				}
			});

			importSuccess = {
				entity: selectedEntity,
				records: result.length,
				files: result.reduce((sum, entry) => sum + entry.count, 0)
			};
			await invalidateAll();
		} catch (error) {
			importError = error instanceof Error ? error.message : String(error);
		} finally {
			importing = false;
		}
	}

	function resetFlow() {
		currentStep = 0;
		selectedEntity = '';
		selectedFiles = [];
		resetResults();
	}
</script>

<svelte:head>
	<title>Import Media</title>
</svelte:head>

<EntityPageHeader title="Import Media" icon="images"></EntityPageHeader>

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
					<h2 class="h4 mb-2">Choose what these assets belong to</h2>
					<p class="mb-0 text-body-secondary">
						Start by choosing whether this batch should be matched against objects or references.
					</p>
				</div>

				<div class="d-flex flex-row justify-content-start flex-wrap gap-2">
					{#each entityStatuses as entry (entry.entity)}
						<BaseButton
							type="button"
							class="btn btn-outline-primary"
							text={entry.label}
							icon={entry.icon}
							onclick={() => handleSelectEntity(entry.entity)}
							disabled={Boolean(entry.error) || entry.count === 0}
						/>
					{/each}
				</div>

				<div class="d-flex flex-wrap gap-3 small text-body-secondary">
					{#each entityStatuses as entry (entry.entity)}
						<span>
							<strong>{entry.label}:</strong>
							{entry.error ? entry.error : `${entry.count} available`}
						</span>
					{/each}
				</div>

				{#if loadErrors.length}
					<div class="alert alert-danger mb-0">
						{#each loadErrors as entry (entry.entity)}
							<div>{entry.label}: {entry.error}</div>
						{/each}
					</div>
				{/if}

				{#if !hasSelectableEntities}
					<div class="alert alert-warning mb-0">
						No objects or references are available in this project.
					</div>
				{/if}
			</div>
		{:else if currentStep === 1}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">
						Select local assets for {selectedEntityDefinition?.label?.toLowerCase()}
					</h2>
					<p class="mb-2 text-body-secondary">
						{getEntityMatchDescription(selectedEntity)}
					</p>
					<p class="mb-0">Supported files: images, videos, audio, and PDFs.</p>
				</div>

				{#if selectedEntityError}
					<div class="alert alert-danger mb-0">{selectedEntityError}</div>
				{:else if selectedEntityRecordCount === 0}
					<div class="alert alert-warning mb-0">
						No {selectedEntityDefinition?.label?.toLowerCase()} are available in this project.
					</div>
				{:else}
					<div class="row g-3 d-flex flex-row align-items-start">
						<div class="flex-shrink-1" style="width: fit-content;">
							<input
								id="media-import-files"
								class="d-none"
								type="file"
								accept="image/*,video/*,audio/*,application/pdf,.pdf"
								multiple
								onchange={handleSelection}
							/>
							<button
								type="button"
								class="btn btn-outline-primary btn-sm d-flex align-items-center justify-content-center gap-2"
								onclick={() => openPicker('media-import-files')}
							>
								<i class="bi bi-images"></i>
								<span>Select files</span>
							</button>
						</div>

						<div class="flex-shrink-1" style="width: fit-content;">
							<input
								id="media-import-folder"
								class="d-none"
								type="file"
								accept="image/*,video/*,audio/*,application/pdf,.pdf"
								multiple
								webkitdirectory
								directory
								onchange={handleSelection}
							/>
							<button
								type="button"
								class="btn btn-outline-primary btn-sm d-flex align-items-center justify-content-center gap-2"
								onclick={() => openPicker('media-import-folder')}
							>
								<i class="bi bi-folder2-open"></i>
								<span>Select folder</span>
							</button>
						</div>
					</div>

					{#if selectedFiles.length}
						<div class="border rounded border-secondary-subtle p-3 bg-body-tertiary">
							<p class="mb-1 fw-semibold">Current selection</p>
							<p class="mb-0 text-body-secondary">{selectedFiles.length} files selected.</p>
						</div>
					{/if}
				{/if}

				{#if analyzeError}
					<div class="alert alert-danger mb-0">{analyzeError}</div>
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
						icon="images"
						text={analyzing
							? 'Analyzing assets...'
							: `Preview ${selectedEntityDefinition?.label?.toLowerCase() ?? 'records'}`}
						onClick={handleAnalyze}
						disabled={analyzing ||
							!!selectedEntityError ||
							!selectedEntityRecordCount ||
							selectedFiles.length === 0}
						loading={analyzing}
					/>
				</div>
			</div>
		{:else if currentStep === 2}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">Review matched {selectedEntityDefinition?.label?.toLowerCase()}</h2>
					<p class="mb-0 text-body-secondary">
						Assets are grouped by {selectedEntityDefinition?.singular?.toLowerCase() ?? 'record'} so you
						can confirm each match before import.
					</p>
				</div>

				{#if analyzeError}
					<div class="alert alert-danger mb-0">{analyzeError}</div>
				{:else if analysis}
					<div class="d-flex flex-wrap gap-3 small text-body-secondary">
						<span
							><strong>{groupedMatches.length}</strong>
							{selectedEntityDefinition?.label?.toLowerCase()} matched</span
						>
						<span><strong>{analysis.readyFileCount}</strong> files ready</span>
						{#if analysis.droppedFileCount}
							<span><strong>{analysis.droppedFileCount}</strong> files dropped</span>
						{/if}
					</div>

					<section class="p-3 d-flex flex-column gap-3">
						<div class="d-flex flex-wrap justify-content-between gap-2 align-items-center">
							<h3 class="h5 mb-0">Matched {selectedEntityDefinition?.label?.toLowerCase()}</h3>
						</div>

						{#if groupedMatches.length === 0}
							<div class="alert alert-warning mb-0">
								No files matched any {selectedEntityDefinition?.singular?.toLowerCase() ?? 'record'} import
								identifiers.
							</div>
						{:else}
							<div class="d-flex flex-column gap-3">
								{#each groupedMatches as group (group.key)}
									<article
										class="border rounded border-secondary-subtle p-3 d-flex flex-column gap-3"
									>
										<div class="d-flex justify-content-between gap-2 align-items-start flex-wrap">
											<div class="d-flex flex-column gap-1">
												<h4 class="h6 mb-0">{group.recordLabel}</h4>
												{#if getRecordSecondaryLabel(selectedEntity, group.record)}
													<div class="small text-body-secondary">
														{getRecordSecondaryLabel(selectedEntity, group.record)}
													</div>
												{/if}
											</div>
											<span class="badge text-bg-light border border-secondary-subtle">
												{group.files.length}
												{group.files.length === 1 ? 'file' : 'files'}
											</span>
										</div>

										<div class="row g-3">
											{#each group.files as item (item.key)}
												<div class="col-12 col-sm-6 col-xl-3">
													<article class="p-2 d-flex flex-column gap-2 h-100">
														<div class="d-flex justify-content-start">
															<AssetViewer file={item.file} />
														</div>
														<div class="small d-flex flex-column gap-1 min-w-0">
															<div class="fw-semibold text-truncate" title={item.file.name}>
																{item.file.name}
															</div>
															{#if getMatchedByLabel(item.matchedBy)}
																<div
																	class="text-body-secondary text-truncate"
																	title={getMatchedByLabel(item.matchedBy)}
																>
																	{getMatchedByLabel(item.matchedBy)}
																</div>
															{/if}
														</div>
													</article>
												</div>
											{/each}
										</div>
									</article>
								{/each}
							</div>
						{/if}
					</section>

					<section class="p-3 d-flex flex-column gap-3">
						<div class="d-flex flex-wrap justify-content-between gap-2 align-items-center">
							<h3 class="h5 mb-0">Dropped files</h3>
						</div>

						{#if analysis.droppedFiles.length === 0}
							<div class="alert alert-success mb-0">
								Every selected file matched at least one {selectedEntityDefinition?.singular?.toLowerCase() ??
									'record'}.
							</div>
						{:else}
							<div class="row g-3">
								{#each analysis.droppedFiles as item (`dropped-${item.file.name}`)}
									<div class="col-12 col-sm-6 col-xl-3">
										<article class="p-2 d-flex flex-column gap-2 h-100">
											<div class="d-flex justify-content-start">
												<AssetViewer file={item.file} />
											</div>
											<div class="small d-flex flex-column gap-1 min-w-0">
												<div class="fw-semibold text-truncate" title={item.file.name}>
													{item.file.name}
												</div>
												<div class="text-body-secondary">{item.reason}</div>
											</div>
										</article>
									</div>
								{/each}
							</div>
						{/if}
					</section>

					{#if importing}
						<div
							id="media-import-progress"
							class="border rounded border-secondary-subtle p-3 d-flex flex-column gap-2 bg-body-tertiary"
						>
							<div class="d-flex justify-content-between gap-3 align-items-center flex-wrap">
								<div>
									<p class="mb-1 fw-semibold">Import progress</p>
									<p class="mb-0 text-body-secondary small">
										{importProgress.completedFiles} / {importProgress.totalFiles} files copied
									</p>
								</div>
								<div class="fw-semibold">{importProgressPercent}%</div>
							</div>
							<div
								class="progress"
								role="progressbar"
								aria-valuenow={importProgressPercent}
								aria-valuemin="0"
								aria-valuemax="100"
							>
								<div
									class="progress-bar progress-bar-striped progress-bar-animated"
									style={`width: ${importProgressPercent}%`}
								></div>
							</div>
							{#if importProgress.recordTitle || importProgress.currentFileName}
								<p class="mb-0 small text-body-secondary">
									{#if importProgress.currentEntity && importProgress.recordTitle}
										<span
											>{ENTITY_CONFIG[importProgress.currentEntity].singular}: {importProgress.recordTitle}</span
										>
									{/if}
									{#if importProgress.currentEntity && importProgress.recordTitle && importProgress.currentFileName}
										<span> · </span>
									{/if}
									{#if importProgress.currentFileName}
										<span>File: {importProgress.currentFileName}</span>
									{/if}
								</p>
							{/if}
						</div>
					{/if}

					{#if importError}
						<div class="alert alert-danger mb-0">{importError}</div>
					{/if}

					{#if importSuccess}
						<div class="alert alert-success mb-0">
							<div>
								Imported {importSuccess.files} assets across {importSuccess.records} records.
							</div>
						</div>
					{/if}
				{/if}

				<div class="d-flex justify-content-between gap-2 flex-wrap">
					<BaseButton
						class="btn btn-sm btn-outline-secondary"
						icon="arrow-left"
						text="Back"
						onClick={goToSelectionStep}
						disabled={importing}
					/>
					<div class="d-flex gap-2 flex-wrap ms-auto">
						{#if importSuccess}
							<BaseButton
								class="btn btn-sm btn-outline-secondary"
								icon="arrow-counterclockwise"
								text="Import another batch"
								onClick={resetFlow}
							/>
							<BaseButton
								class="btn btn-sm btn-primary"
								icon="list-ul"
								text={`Open ${selectedEntityDefinition?.label?.toLowerCase()}`}
								onClick={() => goto(resolve(`/projects/${data.projectId}/${importSuccess.entity}`))}
							/>
						{:else}
							<BaseButton
								class="btn btn-sm btn-primary"
								icon="database-add"
								text={importing ? 'Importing...' : 'Confirm import'}
								onClick={handleImport}
								disabled={importing || !canContinueToConfirmation}
								loading={importing}
							/>
						{/if}
					</div>
				</div>
			</div>
		{/if}
	</div>
</section>
