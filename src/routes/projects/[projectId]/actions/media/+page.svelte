<script>
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';
	import ImportStepsIndicator from '$lib/components/entity-import/ImportStepsIndicator.svelte';
	import MediaImportSelectEntityStep from '$lib/components/media-import/MediaImportSelectEntityStep.svelte';
	import MediaImportFileSelectionStep from '$lib/components/media-import/MediaImportFileSelectionStep.svelte';
	import MediaImportReviewStep from '$lib/components/media-import/MediaImportReviewStep.svelte';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
	import { analyzeEntityMediaImport, MEDIA_IMPORT_ENTITIES } from '$lib/services/media-import.js';

	let { data } = $props();

	const stepLabels = ['Choose entity', 'Select assets', 'Review and import'];

	let currentStep = $state(0);
	let selectedEntity = $state('');
	let selectedFiles = $state([]);
	let analysis = $state(null);
	let analyzeError = $state('');
	let analyzing = $state(false);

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
		selectedFiles = [];
		resetResults();
		currentStep = 1;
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

<EntityPageHeader title="Import Media" icon="images" />

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-3">
		<ImportStepsIndicator {currentStep} {stepLabels} />

		{#if currentStep === 0}
			<MediaImportSelectEntityStep {entityStatuses} onSelect={handleSelectEntity} />
		{:else if currentStep === 1}
			<MediaImportFileSelectionStep
				entityDefinition={selectedEntityDefinition}
				entityError={selectedEntityError}
				entityRecordCount={selectedEntityRecordCount}
				{analyzeError}
				{analyzing}
				{selectedFiles}
				onFileChange={handleSelection}
				onAnalyze={handleAnalyze}
				onBack={goToEntityStep}
			/>
		{:else if currentStep === 2}
			<MediaImportReviewStep
				projectId={data.projectId}
				entity={selectedEntity}
				entityDefinition={selectedEntityDefinition}
				{analysis}
				{analyzeError}
				onBack={goToSelectionStep}
				onChangeEntity={goToEntityStep}
				onReset={resetFlow}
			/>
		{/if}
	</div>
</section>
