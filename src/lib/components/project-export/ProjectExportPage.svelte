<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/entity-pages/EntityPageHeader.svelte';
	import {
		downloadProjectExport,
		PROJECT_EXPORT_FORMATS
	} from '$lib/utils/project-export.js';

	import ProjectExportOptionSelector from './ProjectExportOptionSelector.svelte';
	import ProjectExportStatus from './ProjectExportStatus.svelte';

	let { projectId } = $props();

	let selectedFormat = $state(PROJECT_EXPORT_FORMATS[0]?.key ?? 'flat-csv');
	let exporting = $state(false);
	let exportError = $state('');
	let exportSuccess = $state('');
	let downloadedFileName = $state('');

	const selectedOption = $derived.by(
		() => PROJECT_EXPORT_FORMATS.find((option) => option.key === selectedFormat) ?? PROJECT_EXPORT_FORMATS[0]
	);
	const exportButtonLabel = $derived.by(() => {
		if (exporting) {
			return selectedOption ? `Exporting ${selectedOption.label.toLowerCase()}...` : 'Exporting...';
		}

		return selectedOption ? `Export ${selectedOption.label}` : 'Export';
	});

	function handleSelectFormat(formatKey) {
		selectedFormat = formatKey;
		exportError = '';
		exportSuccess = '';
		downloadedFileName = '';
	}

	async function handleExport() {
		if (exporting || !selectedFormat) {
			return;
		}

		exporting = true;
		exportError = '';
		exportSuccess = '';
		downloadedFileName = '';

		try {
			const result = await downloadProjectExport(projectId, selectedFormat);
			exportSuccess = result.message;
			downloadedFileName = result.fileName;
		} catch (error) {
			exportError = error instanceof Error ? error.message : String(error);
		} finally {
			exporting = false;
		}
	}
</script>

<svelte:head>
	<title>Export</title>
</svelte:head>

<EntityPageHeader title="Export" icon="download"></EntityPageHeader>

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-4">
		<div class="d-flex flex-column gap-2">
			<h2 class="h4 mb-0">Export project data</h2>
			<p class="mb-2">
				Choose one export format, then download the generated file directly from the browser.
			</p>
			
		</div>

		<div class="d-flex flex-column gap-3">
			<div class="d-flex flex-column gap-2">
				<p class="mb-0 fw-semibold">Format</p>
				<ProjectExportOptionSelector
					options={PROJECT_EXPORT_FORMATS}
					bind:selectedKey={selectedFormat}
					disabled={exporting}
					onSelect={handleSelectFormat}
				/>
			</div>

			{#if selectedOption}
				<div class="d-flex flex-column gap-2">
					
					<p class="mb-2">{selectedOption.description}</p>
				</div>
			{/if}
		</div>

		<div class="d-flex flex-wrap gap-2">
			<BaseButton
				class="btn btn-primary"
				icon="download"
				text={exportButtonLabel}
				onClick={handleExport}
				disabled={exporting}
				loading={exporting}
			/>
		</div>

		<ProjectExportStatus error={exportError} success={exportSuccess} fileName={downloadedFileName} />
	</div>
</section>