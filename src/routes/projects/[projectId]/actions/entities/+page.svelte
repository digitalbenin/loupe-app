<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { IconArrowRight, IconArrowLeft, IconDatabase, IconFileImport } from '@tabler/icons-svelte';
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

	const selectedImportEntityLabel = $derived(
		selectedImportDefinition?.label?.toLowerCase() ?? ''
	);

	function resetImportResults() {
		parseResult = null;
		parseError = '';
	}

	function handleSelectEntity(entity) {
		selectedEntity = entity;
		selectedFile = null;
		resetImportResults();
	}

	function handleFileChange(event) {
		selectedFile = event.currentTarget.files?.[0] ?? null;
		resetImportResults();
	}

	async function handlePreview() {
		if (parsing) return;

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
					{parsing}
					{selectedFile}
					onFileChange={handleFileChange}
					onPreview={handlePreview}
					onBack={goToEntityStep}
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

<footer
	class="bg-white border-top border-secondary-subtle px-4 py-3 d-flex justify-content-between sticky-bottom mx-n4"
	style="z-index: 1030;"
>
	<div class="d-flex align-items-center gap-2">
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
	</div>
	<div class="d-flex align-items-center gap-2">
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
				disabled={!selectedFile || parsing}
				onclick={handlePreview}
			>
				{#if parsing}
					<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
					<span>Reading CSV...</span>
				{:else}
					<span>Next</span>
					<IconArrowRight size={16} />
				{/if}
			</button>
		{:else if currentStep === 2 && importSuccess}
			<button
				type="button"
				class="btn btn-primary btn-sm d-flex align-items-center gap-2"
				onclick={handleOpenList}
			>
				<IconDatabase size={16} />
				<span>Open {selectedImportEntityLabel}</span>
			</button>
		{:else if currentStep === 2}
			<button
				type="button"
				class="btn btn-primary btn-sm d-flex align-items-center gap-2"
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
	</div>
</footer>
