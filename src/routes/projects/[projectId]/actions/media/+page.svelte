<script>
	import { tick } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';
	import ImportStepsIndicator from '$lib/components/entity-import/ImportStepsIndicator.svelte';
	import MediaImportSelectEntityStep from '$lib/components/media-import/MediaImportSelectEntityStep.svelte';
	import MediaImportFileSelectionStep from '$lib/components/media-import/MediaImportFileSelectionStep.svelte';
	import MediaImportReviewStep from '$lib/components/media-import/MediaImportReviewStep.svelte';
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
	let analyzing = $state(false);
	let importing = $state(false);
	let importError = $state('');
	let importSuccess = $state(null);
	let importProgress = $state({
		completedFiles: 0,
		totalFiles: 0,
		currentFileName: null,
		recordTitle: null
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
	const selectedEntityStatus = $derived(
		entityStatuses.find((entry) => entry.entity === selectedEntity) ?? null
	);
	const selectedEntityDefinition = $derived(selectedEntity ? ENTITY_CONFIG[selectedEntity] : null);
	const selectedEntityError = $derived(selectedEntityStatus?.error ?? '');
	const selectedEntityRecordCount = $derived(
		selectedEntityStatus?.error ? 0 : (selectedEntityStatus?.count ?? 0)
	);

	function resetResults() {
		analysis = null;
		analyzeError = '';
	}

	function handleSelectEntity(entity) {
		const status = entityStatuses.find((entry) => entry.entity === entity);
		if (!status || status.error || status.count === 0) return;
		selectedEntity = entity;
	}

	function goToNextStep() {
		if (currentStep === 0) {
			if (!selectedEntity) return;
			selectedFiles = [];
			resetResults();
			currentStep = 1;
		} else if (currentStep === 1) {
			handleAnalyze();
		}
	}

	function handleSelection(event) {
		selectedFiles = Array.from(event.currentTarget.files ?? []);
		resetResults();
		currentStep = 1;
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
		await tick();
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

		try {
			analysis = analyzeEntityMediaImport(
				selectedEntity,
				selectedFiles,
				data.recordsByEntity[selectedEntity] ?? []
			);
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
	}

	async function handleImport() {
		if (!analysis?.readyFileCount) {
			importError = 'No matched assets are ready to import.';
			return;
		}

		importing = true;
		importError = '';
		importSuccess = null;

		const assignments =
			analysis.readyRecords?.map((entry) => ({
				recordId: entry.record.id,
				recordTitle:
					entry.record.title || entry.record.name || entry.record.id || 'Untitled record',
				currentMedia: entry.record.media ?? [],
				files: entry.files.map((item) => item.file)
			})) ?? [];
		const totalFiles = assignments.reduce((sum, entry) => sum + entry.files.length, 0);

		importProgress = { completedFiles: 0, totalFiles, currentFileName: null, recordTitle: null };

		await tick();
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

		try {
			const result = await importEntityMediaRecords(data.projectId, selectedEntity, assignments, {
				onProgress: ({ completedFiles, currentFileName, recordTitle }) => {
					importProgress = { completedFiles, totalFiles, currentFileName, recordTitle };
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
</script>

<svelte:head>
	<title>Import Media</title>
</svelte:head>

<EntityPageHeader
	title="Import media"
	icon="images"
	description="Import your data effortlessly using a pre-defined template to ensure consistency, accuracy, and a streamlined setup process."
	headerBgClass="bg-gray-200"
	headerTextClass="text-dark"
/>

<div class="d-flex flex-column flex-grow-1 mx-n4">
	<div class="bg-white border-bottom border-secondary-subtle px-4 py-3">
		<ImportStepsIndicator {currentStep} {stepLabels} />
	</div>

	<div class="flex-grow-1 p-4 col-12 col-md-10">
		{#if currentStep === 0}
			<MediaImportSelectEntityStep
				{entityStatuses}
				{selectedEntity}
				onSelect={handleSelectEntity}
			/>
		{:else if currentStep === 1}
			<MediaImportFileSelectionStep
				entityDefinition={selectedEntityDefinition}
				entityError={selectedEntityError}
				entityRecordCount={selectedEntityRecordCount}
				{analyzeError}
				{selectedFiles}
				{analyzing}
				onFileChange={handleSelection}
			/>
		{:else if currentStep === 2}
			<MediaImportReviewStep
				entityDefinition={selectedEntityDefinition}
				actors={data.recordsByEntity.actors ?? []}
				{analysis}
				{analyzeError}
				{importing}
				{importError}
				{importSuccess}
			/>
		{/if}
	</div>
</div>

<footer
	class="bg-white border-top border-secondary-subtle px-4 py-3 d-flex justify-content-between sticky-bottom mx-n4"
	style="z-index: 1030;"
>
	{#if currentStep > 0}
		<button
			type="button"
			class="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
			disabled={importing}
			onclick={() => {
				if (currentStep === 1) {
					goToEntityStep();
				} else if (currentStep === 2) {
					goToSelectionStep();
				}
			}}
		>
			<i class="bi bi-arrow-left"></i>
			<span>Back</span>
		</button>
	{:else}
		<div></div>
	{/if}
	{#if currentStep === 0}
		<button
			type="button"
			class="btn btn-primary btn-sm d-flex align-items-center gap-2"
			disabled={!selectedEntity}
			onclick={goToNextStep}
		>
			<span>Next</span>
			<i class="bi bi-arrow-right"></i>
		</button>
	{:else if currentStep === 1}
		<button
			type="button"
			class="btn btn-primary btn-sm d-flex align-items-center gap-2"
			disabled={!selectedFiles.length || analyzing}
			onclick={goToNextStep}
		>
			<span>{analyzing ? 'Analyzing...' : 'Next'}</span>
			{#if !analyzing}
				<i class="bi bi-arrow-right"></i>
			{/if}
		</button>
	{:else if currentStep === 2 && !importSuccess}
		<div class="d-flex align-items-center gap-3 flex-grow-1 justify-content-end">
			{#if importing}
				<div class="d-flex flex-column gap-1" style="width: 280px;">
					<div class="d-flex justify-content-between small text-body-secondary">
						<span>{importProgress.completedFiles} / {importProgress.totalFiles} files</span>
						<span
							>{importProgress.totalFiles
								? Math.min(
										100,
										Math.round((importProgress.completedFiles / importProgress.totalFiles) * 100)
									)
								: 0}%</span
						>
					</div>
					<div
						class="progress"
						style="height: 6px;"
						role="progressbar"
						aria-valuenow={importProgress.totalFiles
							? Math.min(
									100,
									Math.round((importProgress.completedFiles / importProgress.totalFiles) * 100)
								)
							: 0}
						aria-valuemin="0"
						aria-valuemax="100"
					>
						<div
							class="progress-bar progress-bar-striped progress-bar-animated"
							style={`width: ${importProgress.totalFiles ? Math.min(100, Math.round((importProgress.completedFiles / importProgress.totalFiles) * 100)) : 0}%`}
						></div>
					</div>
				</div>
			{/if}
			<button
				type="button"
				class="btn btn-primary btn-sm d-flex align-items-center gap-2 flex-shrink-0"
				disabled={importing || !analysis?.readyFileCount}
				onclick={handleImport}
			>
				{#if importing}
					<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
				{/if}
				<span>{importing ? 'Uploading media' : 'Import'}</span>
			</button>
		</div>
	{:else}
		<div></div>
	{/if}
</footer>
