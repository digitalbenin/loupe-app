<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		IconAlertCircle,
		IconArrowRight,
		IconArrowLeft,
		IconDatabase,
		IconFileImport,
		IconMoodCheck
	} from '@tabler/icons-svelte';
	import ActionFooter from '$lib/components/shared/ActionFooter.svelte';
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
	let validationId = 0;

	let importTrigger = $state(null);
	let importing = $state(false);
	let importSuccess = $state(null);
	let importError = $state('');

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

	const selectedImportEntityLabel = $derived(selectedImportDefinition?.label?.toLowerCase() ?? '');

	function resetImportResults() {
		validationId += 1;
		parseResult = null;
		parseError = '';
		parsing = false;
	}

	function handleSelectEntity(entity) {
		selectedEntity = entity;
		selectedFile = null;
		resetImportResults();
	}

	async function handleFileSelect(file) {
		selectedFile = file;
		resetImportResults();
		if (!file || !selectedEntity) return;

		const requestId = validationId;
		const entity = selectedEntity;
		parsing = true;

		try {
			const source = await file.text();
			if (requestId !== validationId) return;
			parseResult = parseEntityImportCsv(entity, source);
		} catch (error) {
			if (requestId === validationId) {
				parseError = error instanceof Error ? error.message : String(error);
			}
		} finally {
			if (requestId === validationId) parsing = false;
		}
	}

	async function handleImportSuccess() {
		await invalidateAll();
	}

	function goToNextStep() {
		currentStep += 1;
	}

	function goToEntityStep() {
		currentStep = 0;
		selectedEntity = '';
		selectedFile = null;
		resetImportResults();
	}

	function goToUploadStep() {
		importError = '';
		currentStep = 1;
	}

	function resetImportFlow() {
		currentStep = 0;
		selectedEntity = '';
		selectedFile = null;
		resetImportResults();
		importTrigger = null;
		importing = false;
		importSuccess = null;
		importError = '';
	}

	function handleOpenList() {
		goto(resolve(`/projects/${data.projectId}/${parseResult?.entity}`));
	}
</script>

<svelte:head>
	<title>Import data</title>
</svelte:head>

<EntityPageHeader
	title="Import data"
	icon="boxes"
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
			<div class="bg-white rounded-4 p-4">
				<ImportEntitySelectStep
					entities={data.importEntities}
					definitions={data.importDefinitions}
					onSelect={handleSelectEntity}
				/>
			</div>
		{:else if currentStep === 1}
			<div class="bg-white rounded-4 p-4">
				<ImportUploadStep
					definition={selectedImportDefinition}
					{parseError}
					{parseResult}
					{parsing}
					{selectedFile}
					onFileSelect={handleFileSelect}
				/>
			</div>
		{:else if currentStep === 2 && parseResult}
			<div class="bg-white rounded-4 p-4">
				<ImportReviewStep
					projectId={data.projectId}
					definition={selectedImportDefinition}
					{parseResult}
					bind:importTrigger
					bind:importing
					bind:importSuccess
					bind:importError
					onImportSuccess={handleImportSuccess}
				/>
			</div>
		{/if}
	</div>
</div>

<ActionFooter rightClass="gap-3">
	{#snippet left()}
		{#if currentStep > 0}
			<button
				type="button"
				class="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
				disabled={importing}
				onclick={() => {
					if (currentStep === 1) {
						goToEntityStep();
					} else if (currentStep === 2) {
						if (importSuccess) {
							resetImportFlow();
						} else {
							goToUploadStep();
						}
					}
				}}
			>
				<IconArrowLeft size={16} />
				<span>{importSuccess ? 'Process another file' : 'Back'}</span>
			</button>
		{/if}
	{/snippet}
	{#snippet right()}
		{#if currentStep === 2}
			{#if importSuccess}
				<div class="d-flex align-items-center gap-1" role="status">
					<IconMoodCheck size={16} stroke={1.5} class="text-success flex-shrink-0" />
					<span class="small text-success">
						Imported {importSuccess.count}
						{selectedImportEntityLabel} successfully.
					</span>
				</div>
			{:else if importError}
				<div class="d-flex align-items-center gap-1" role="alert">
					<IconAlertCircle size={16} stroke={1.5} class="text-danger flex-shrink-0" />
					<span class="small text-danger import-error">Import failed. {importError}</span>
				</div>
			{/if}
		{/if}
		{#if currentStep === 0}
			<button
				type="button"
				class="btn btn-primary btn-sm d-flex align-items-center gap-2"
				disabled={!selectedEntity}
				onclick={goToNextStep}
			>
				<span>Next</span>
				<IconArrowRight size={16} />
			</button>
		{:else if currentStep === 1}
			<button
				type="button"
				class="btn btn-primary btn-sm d-flex align-items-center gap-2"
				disabled={parsing || !parseResult?.records.length}
				onclick={goToNextStep}
			>
				<span>Next</span>
				<IconArrowRight size={16} />
			</button>
		{:else if currentStep === 2 && importSuccess}
			<button
				type="button"
				class="btn btn-primary btn-sm d-flex align-items-center gap-2 flex-shrink-0"
				onclick={handleOpenList}
			>
				<IconDatabase size={16} />
				<span>Open {selectedImportEntityLabel}</span>
			</button>
		{:else if currentStep === 2}
			<button
				type="button"
				class="btn btn-primary btn-sm d-flex align-items-center gap-2 flex-shrink-0"
				disabled={importing}
				onclick={() => importTrigger?.()}
			>
				{#if importing}
					<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
					<span>Importing...</span>
				{:else}
					<IconFileImport size={16} />
					<span>Import</span>
				{/if}
			</button>
		{/if}
	{/snippet}
</ActionFooter>

<style>
	.import-error {
		max-height: 8rem;
		overflow: auto;
		overflow-wrap: anywhere;
	}
</style>
