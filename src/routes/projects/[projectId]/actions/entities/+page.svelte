<script>
	import { page } from '$app/state';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';
	import ImportStepsIndicator from '$lib/components/entity-import/ImportStepsIndicator.svelte';
	import ImportEntitySelectStep from '$lib/components/entity-import/ImportEntitySelectStep.svelte';
	import ImportUploadStep from '$lib/components/entity-import/ImportUploadStep.svelte';
	import ImportReviewStep from '$lib/components/entity-import/ImportReviewStep.svelte';
	import { parseEntityImportCsv } from '$lib/services/object-import.js';

	let { data } = $props();

	const stepLabels = ['Choose entity', 'Upload CSV', 'Review'];

	let currentStep = $state(0);
	let selectedEntity = $state('');
	let autoSelected = $state(false);
	let selectedFile = $state(null);
	let parseResult = $state(null);
	let parseError = $state('');
	let parsing = $state(false);

	$effect(() => {
		if (autoSelected) return;
		const entityFromUrl = page.url.searchParams.get('entity');
		if (entityFromUrl && data.importEntities.includes(entityFromUrl)) {
			selectedEntity = entityFromUrl;
			currentStep = 1;
		}
		autoSelected = true;
	});

	const selectedImportDefinition = $derived(
		selectedEntity ? data.importDefinitions[selectedEntity] : null
	);

	function resetImportResults() {
		parseResult = null;
		parseError = '';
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
	}

	function resetImportFlow() {
		currentStep = 0;
		selectedEntity = '';
		selectedFile = null;
		resetImportResults();
	}
</script>

<svelte:head>
	<title>Import Entities</title>
</svelte:head>

<EntityPageHeader title="Import Entities" icon="boxes"></EntityPageHeader>

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-3">
		<ImportStepsIndicator {currentStep} {stepLabels} />

		{#if currentStep === 0}
			<ImportEntitySelectStep
				entities={data.importEntities}
				definitions={data.importDefinitions}
				onSelect={handleSelectEntity}
			/>
		{:else if currentStep === 1}
			<ImportUploadStep
				definition={selectedImportDefinition}
				{parseError}
				{parsing}
				{selectedFile}
				onFileChange={handleFileChange}
				onPreview={handlePreview}
				onBack={goToEntityStep}
			/>
		{:else if currentStep === 2 && parseResult}
			<ImportReviewStep
				projectId={data.projectId}
				definition={selectedImportDefinition}
				{parseResult}
				{goToUploadStep}
				{goToEntityStep}
				{resetImportFlow}
			/>
		{/if}
	</div>
</section>
