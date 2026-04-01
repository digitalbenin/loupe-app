<script>
	import { tick } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import BaseBadge from '$lib/components/base/BaseBadge.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/entity-pages/EntityPageHeader.svelte';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
	import { importEntityMediaRecords } from '$lib/entities/actions.js';
	import { analyzeProjectMediaImport, MEDIA_IMPORT_ENTITIES } from '$lib/utils/media-import.js';

	let { data } = $props();

	const stepLabels = ['Select assets', 'Review and import'];
	const emptyEntityAnalysis = {
		readyRecords: [],
		readyFileCount: 0
	};
	const reviewTabConfig = [
		{ key: 'objects', label: 'Matched objects', inactiveClass: 'btn-outline-primary', activeClass: 'btn-primary' },
		{ key: 'references', label: 'Matched references', inactiveClass: 'btn-outline-primary', activeClass: 'btn-primary' },
		{ key: 'dropped', label: 'Dropped files', inactiveClass: 'btn-outline-danger', activeClass: 'btn-danger' }
	];

	let currentStep = $state(0);
	let selectedFiles = $state([]);
	let analysis = $state(null);
	let activeReviewTab = $state('objects');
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
			icon: ENTITY_CONFIG[entity].icon,
			count: data.recordsByEntity[entity]?.length ?? 0,
			error: data.errorsByEntity[entity] ?? ''
		}))
	);
	const loadErrors = $derived(entityStatuses.filter((entry) => entry.error));
	const blockingErrorMessage = $derived(
		loadErrors.map((entry) => `${entry.label}: ${entry.error}`).join(' ')
	);
	const totalAvailableRecords = $derived(
		entityStatuses.reduce((sum, entry) => sum + (entry.error ? 0 : entry.count), 0)
	);
	const objectAnalysis = $derived(analysis?.entities?.objects ?? emptyEntityAnalysis);
	const referenceAnalysis = $derived(analysis?.entities?.references ?? emptyEntityAnalysis);
	const matchedObjectAssets = $derived(buildLinkedAssets('objects', objectAnalysis));
	const matchedReferenceAssets = $derived(buildLinkedAssets('references', referenceAnalysis));
	const reviewTabs = $derived(
		reviewTabConfig.map((tab) => ({
			...tab,
			count:
				tab.key === 'dropped'
					? analysis?.droppedFileCount ?? 0
					: analysis?.entities?.[tab.key]?.readyFileCount ?? 0
		}))
	);
	const canContinueToConfirmation = $derived(Boolean(analysis?.readyFileCount) && !analyzeError);
	const importProgressPercent = $derived(
		importProgress.totalFiles
			? Math.min(100, Math.round((importProgress.completedFiles / importProgress.totalFiles) * 100))
			: 0
	);
	const importedEntities = $derived(
		MEDIA_IMPORT_ENTITIES.filter((entity) => (importSuccess?.entities?.[entity]?.files ?? 0) > 0)
	);

	function getRecordLabel(recordLabel) {
		return recordLabel || 'Untitled record';
	}

	function buildLinkedAssets(entity, entityAnalysis) {
		return entityAnalysis?.readyRecords?.flatMap((entry) =>
			entry.files.map((item) => ({
				key: `${entity}-${entry.record.id}-${item.file.name}`,
				file: item.file,
				recordLabel: entry.record.title || entry.record.name || entry.record.id,
				matchedBy: item.matchedBy
			}))
		) ?? [];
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

	function getDefaultReviewTab(nextAnalysis) {
		if ((nextAnalysis?.entities?.objects?.readyFileCount ?? 0) > 0) {
			return 'objects';
		}

		if ((nextAnalysis?.entities?.references?.readyFileCount ?? 0) > 0) {
			return 'references';
		}

		return 'dropped';
	}

	function resetResults() {
		analysis = null;
		activeReviewTab = 'objects';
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

	function handleSelection(event) {
		selectedFiles = Array.from(event.currentTarget.files ?? []);
		resetResults();
		currentStep = 0;
	}

	function openPicker(id) {
		document.getElementById(id)?.click();
	}

	async function handleAnalyze() {
		if (!selectedFiles.length) {
			analyzeError = 'Select one or more files or a folder before continuing.';
			return;
		}

		if (blockingErrorMessage) {
			analyzeError = blockingErrorMessage;
			return;
		}

		if (!totalAvailableRecords) {
			analyzeError = 'No objects or references are available in this project.';
			return;
		}

		analyzing = true;
		analyzeError = '';
		importError = '';

		try {
			const nextAnalysis = analyzeProjectMediaImport(selectedFiles, data.recordsByEntity);
			analysis = nextAnalysis;
			activeReviewTab = getDefaultReviewTab(nextAnalysis);
			currentStep = 1;
		} catch (error) {
			analysis = null;
			analyzeError = error instanceof Error ? error.message : String(error);
			currentStep = 1;
		} finally {
			analyzing = false;
		}
	}

	function goToSelectionStep() {
		currentStep = 0;
		importError = '';
	}

	async function scrollToImportProgress() {
		await tick();
		document.getElementById('media-import-progress')?.scrollIntoView({
			behavior: 'smooth',
			block: 'end'
		});
	}

	async function handleImport() {
		if (!analysis?.readyFileCount) {
			importError = 'No matched assets are ready to import.';
			return;
		}

		importing = true;
		importError = '';
		importSuccess = null;

		try {
			const assignmentsByEntity = MEDIA_IMPORT_ENTITIES.map((entity) => ({
				entity,
				assignments:
					analysis.entities?.[entity]?.readyRecords?.map((entry) => ({
						recordId: entry.record.id,
						recordTitle: entry.record.title || entry.record.name || entry.record.id,
						currentMedia: entry.record.media ?? [],
						files: entry.files.map((item) => item.file)
					})) ?? []
			})).filter((entry) => entry.assignments.length);
			const totalFiles = assignmentsByEntity.reduce(
				(sum, entry) =>
					sum + entry.assignments.reduce((entitySum, assignment) => entitySum + assignment.files.length, 0),
				0
			);
			let completedFiles = 0;
			const importedByEntity = {};

			importProgress = {
				completedFiles: 0,
				totalFiles,
				currentFileName: null,
				recordTitle: null,
				currentEntity: null
			};
			await scrollToImportProgress();

			for (const { entity, assignments } of assignmentsByEntity) {
				const entityTotalFiles = assignments.reduce((sum, entry) => sum + entry.files.length, 0);
				const result = await importEntityMediaRecords(data.projectId, entity, assignments, {
					onProgress: ({ completedFiles: entityCompletedFiles, currentFileName, recordTitle }) => {
						importProgress = {
							completedFiles: completedFiles + entityCompletedFiles,
							totalFiles,
							currentFileName,
							recordTitle,
							currentEntity: entity
						};
					}
				});

				completedFiles += entityTotalFiles;
				importedByEntity[entity] = {
					records: result.length,
					files: result.reduce((sum, entry) => sum + entry.count, 0)
				};
			}

			importSuccess = {
				entities: importedByEntity,
				records: Object.values(importedByEntity).reduce((sum, entry) => sum + entry.records, 0),
				files: Object.values(importedByEntity).reduce((sum, entry) => sum + entry.files, 0)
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
				<div class={`rounded-pill px-3 py-2 small fw-semibold ${index === currentStep ? 'bg-primary text-white' : 'bg-body-tertiary text-body-secondary'}`}>
					{index + 1}. {label}
				</div>
			{/each}
		</div>

		{#if currentStep === 0}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">Select local assets</h2>
					<p class="mb-2 text-body-secondary">
						Choose multiple files or an entire folder. Each asset is matched across objects and references using inventory numbers, titles, and CSV import media identifiers. Files with no match are dropped.
					</p>
					<p class="mb-0">Supported files: images, videos, audio, and PDFs.</p>
				</div>

				

				{#if blockingErrorMessage}
					<div class="alert alert-danger mb-0">{blockingErrorMessage}</div>
				{:else if totalAvailableRecords === 0}
					<div class="alert alert-warning mb-0">No objects or references are available in this project.</div>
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

				<div class="d-flex justify-content-end gap-2 flex-wrap">
					<BaseButton
						class="btn btn-sm btn-primary"
						icon="images"
						text={analyzing ? 'Analyzing assets...' : 'Preview import'}
						onClick={handleAnalyze}
						disabled={
							analyzing ||
							!!blockingErrorMessage ||
							!totalAvailableRecords ||
							selectedFiles.length === 0
						}
						loading={analyzing}
					/>
				</div>
			</div>
		{:else if currentStep === 1}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">Review the matched assets</h2>
					<p class="mb-0 text-body-secondary">
						Matched files are ready for import. Confirm here to save them and associate them with both objects and references where the identifiers matched.
					</p>
				</div>

				{#if analyzeError}
					<div class="alert alert-danger mb-0">{analyzeError}</div>
				{:else if analysis}
					

					<div class="d-flex flex-wrap gap-2" role="tablist" aria-label="Media import results">
						{#each reviewTabs as tab (tab.key)}
							<button
								type="button"
								class={`btn btn-sm ${activeReviewTab === tab.key ? tab.activeClass : tab.inactiveClass}`}
								role="tab"
								aria-selected={activeReviewTab === tab.key}
								onclick={() => {
									activeReviewTab = tab.key;
								}}
							>
								{tab.label} ({tab.count})
							</button>
						{/each}
					</div>

					{#if activeReviewTab === 'objects'}
						<section class="p-3 d-flex flex-column gap-3" role="tabpanel">
							<div class="d-flex flex-wrap justify-content-between gap-2 align-items-center">
								<h3 class="h5 mb-0">Matched objects</h3>
							</div>

							{#if matchedObjectAssets.length === 0}
								<div class="alert alert-warning mb-0">No files matched any object import identifiers.</div>
							{:else}
								<div class="row g-3">
									{#each matchedObjectAssets as item (item.key)}
										<div class="col-12 col-sm-6 col-xl-3">
											<article class="p-2 d-flex flex-column gap-2 h-100">
												<div class="d-flex justify-content-start">
													<AssetViewer file={item.file} />
												</div>
												<div class="small d-flex flex-column gap-1 min-w-0">
													<div class="fw-semibold text-truncate mb-2" title={item.file.name}>
														{item.file.name}
													</div>
													<div class="d-flex align-items-center gap-1 small fw-semibold">
														<span>Linked to</span>
													</div>
													<div class="text-dark py-0 text-truncate" title={getRecordLabel(item.recordLabel)}>
														{getRecordLabel(item.recordLabel)}
													</div>
													{#if getMatchedByLabel(item.matchedBy)}
														<div class="text-body-secondary text-truncate" title={getMatchedByLabel(item.matchedBy)}>
															{getMatchedByLabel(item.matchedBy)}
														</div>
													{/if}
												</div>
											</article>
										</div>
									{/each}
								</div>
							{/if}
						</section>
					{:else if activeReviewTab === 'references'}
						<section class="p-3 d-flex flex-column gap-3" role="tabpanel">
							<div class="d-flex flex-wrap justify-content-between gap-2 align-items-center">
								<h3 class="h5 mb-0">Matched references</h3>
							</div>

							{#if matchedReferenceAssets.length === 0}
								<div class="alert alert-warning mb-0">No files matched any reference import identifiers.</div>
							{:else}
								<div class="row g-3">
									{#each matchedReferenceAssets as item (item.key)}
										<div class="col-12 col-sm-6 col-xl-3">
											<article class="p-2 d-flex flex-column gap-2 h-100">
												<div class="d-flex justify-content-start">
													<AssetViewer file={item.file} />
												</div>
												<div class="small d-flex flex-column gap-1 min-w-0">
													<div class="fw-semibold text-truncate mb-2" title={item.file.name}>
														{item.file.name}
													</div>
													<div class="d-flex align-items-center gap-1 small fw-semibold">
														<span>Linked to</span>
													</div>
													<div class="text-dark py-0 text-truncate" title={getRecordLabel(item.recordLabel)}>
														{getRecordLabel(item.recordLabel)}
													</div>
													{#if getMatchedByLabel(item.matchedBy)}
														<div class="text-body-secondary text-truncate" title={getMatchedByLabel(item.matchedBy)}>
															{getMatchedByLabel(item.matchedBy)}
														</div>
													{/if}
												</div>
											</article>
										</div>
									{/each}
								</div>
							{/if}
						</section>
					{:else}
						<section class="p-3 d-flex flex-column gap-3" role="tabpanel">
							<div class="d-flex flex-wrap justify-content-between gap-2 align-items-center">
								<h3 class="h5 mb-0">Dropped files</h3>
							</div>

							{#if analysis.droppedFiles.length === 0}
								<div class="alert alert-success mb-0">Every selected file matched at least one object or reference.</div>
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
					{/if}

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
							<div class="progress" role="progressbar" aria-valuenow={importProgressPercent} aria-valuemin="0" aria-valuemax="100">
								<div class="progress-bar progress-bar-striped progress-bar-animated" style={`width: ${importProgressPercent}%`}></div>
							</div>
							{#if importProgress.recordTitle || importProgress.currentFileName}
								<p class="mb-0 small text-body-secondary">
									{#if importProgress.currentEntity && importProgress.recordTitle}
										<span>{ENTITY_CONFIG[importProgress.currentEntity].singular}: {importProgress.recordTitle}</span>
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
							<div>Imported {importSuccess.files} assets across {importSuccess.records} records.</div>
							<div class="small mt-1 d-flex flex-wrap gap-3">
								{#if importSuccess.entities.objects}
									<span>Objects: {importSuccess.entities.objects.files} files across {importSuccess.entities.objects.records} records</span>
								{/if}
								{#if importSuccess.entities.references}
									<span>References: {importSuccess.entities.references.files} files across {importSuccess.entities.references.records} records</span>
								{/if}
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
							{#each importedEntities as entity (entity)}
								<BaseButton
									class="btn btn-sm btn-primary"
									icon="list-ul"
									text={`Open ${ENTITY_CONFIG[entity].label.toLowerCase()}`}
									onClick={() => goto(resolve(`/projects/${data.projectId}/${entity}`))}
								/>
							{/each}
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