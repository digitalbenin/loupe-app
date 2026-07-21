<script>
	import {
		IconTable,
		IconBraces,
		IconPackage,
		IconDownload,
		IconCircleCheckFilled,
		IconBulb,
		IconMoodCheck,
		IconAlertCircle
	} from '@tabler/icons-svelte';
	import { downloadProjectExport, PROJECT_EXPORT_FORMATS } from '$lib/services/project-export.js';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';

	let { data } = $props();

	const objectCount = $derived(Number(data.objectCount ?? 0));
	const isZipFormat = $derived(selectedFormat === 'zip-csv');

	function formatBytes(bytes) {
		if (!bytes || bytes === 0) return '0 B';
		const units = ['B', 'KB', 'MB', 'GB'];
		const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
		const value = bytes / 1024 ** i;
		return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[i]}`;
	}

	const formattedMediaSize = $derived(formatBytes(Number(data.mediaSize ?? 0)));

	const FORMAT_ICONS = {
		'flat-csv': IconTable,
		'zip-csv': IconPackage,
		'objects-json': IconBraces
	};

	let selectedFormat = $state(PROJECT_EXPORT_FORMATS[0]?.key ?? 'flat-csv');
	let exporting = $state(false);
	let exportError = $state('');
	let exportSuccess = $state('');
	let downloadedFileName = $state('');
	let includeMedia = $state(false);
	let showSuccess = $state(false);
	let showError = $state(false);
	let footerMessage = $state('');

	function handleSelectFormat(formatKey) {
		selectedFormat = formatKey;
		exportError = '';
		exportSuccess = '';
		downloadedFileName = '';
		showSuccess = false;
		showError = false;
		footerMessage = '';
	}

	async function handleExport() {
		if (exporting || !selectedFormat) {
			return;
		}

		exporting = true;
		exportError = '';
		exportSuccess = '';
		downloadedFileName = '';
		showSuccess = false;
		showError = false;
		footerMessage = '';

		try {
			const result = await downloadProjectExport(data.projectId, selectedFormat, {}, includeMedia);
			exportSuccess = result.message;
			downloadedFileName = result.fileName;
			showSuccess = true;
			footerMessage = 'Export completed';
		} catch (error) {
			exportError = error instanceof Error ? error.message : String(error);
			showError = true;
			footerMessage = exportError;
		} finally {
			exporting = false;
		}
	}
</script>

<svelte:head>
	<title>Export</title>
</svelte:head>

<EntityPageHeader
	title="Export data"
	icon="download"
	description="Download your project data as a file — to back up, share, or use in another tool."
	headerBgClass="bg-gray-200"
	headerTextClass="text-dark"
/>

<section class="flex-grow-1">
	<div class="d-flex gap-3 p-4">
		<!-- Left column -->
		<div class="d-flex flex-column gap-4 flex-grow-1">
			<!-- Contextual help card -->
			<div class="bg-white rounded-4 p-4">
				<h3
					class="h3 mb-2"
					style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
				>
					About exporting data
				</h3>
				<p class="text-secondary mb-0">
					Export your project data as a file you can use outside Okpan — for analysis, sharing, or
					archiving. You can choose the format and filter exactly which objects to include before
					exporting.
				</p>
			</div>

			<!-- Options card -->
			<div class="bg-white rounded-4 p-4">
				<div class="d-flex flex-column gap-3">
					<p class="fs-8 text-uppercase text-body-secondary mb-0">Options</p>

					<div class="d-flex flex-column gap-2">
						<p class="text-secondary mb-0">Select the format</p>
						<div class="d-flex gap-2">
							{#each PROJECT_EXPORT_FORMATS as option (option.key)}
								<label
									class="d-flex flex-column align-items-center justify-content-center gap-2 p-2 border rounded-4 cursor-pointer flex-shrink-0"
									class:border-success={selectedFormat === option.key}
									class:border-secondary-subtle={selectedFormat !== option.key}
									style="width: 86px;"
								>
									<input
										type="radio"
										name="exportFormat"
										value={option.key}
										checked={selectedFormat === option.key}
										onchange={() => handleSelectFormat(option.key)}
										class="d-none"
									/>
									{#if FORMAT_ICONS[option.key]}
										{@const IconComponent = FORMAT_ICONS[option.key]}
										<div
											class:text-success={selectedFormat === option.key}
											class:text-secondary={selectedFormat !== option.key}
										>
											<IconComponent size={32} />
										</div>
									{/if}
									<div class="d-flex gap-1 align-items-center justify-content-center w-100">
										<span
											class="d-flex align-items-center justify-content-center flex-shrink-0"
											class:bg-success={selectedFormat === option.key}
											class:border-success={selectedFormat === option.key}
											class:bg-white={selectedFormat !== option.key}
											class:border={selectedFormat !== option.key}
											class:border-secondary-subtle={selectedFormat !== option.key}
											style="width: 16px; height: 16px; border-radius: 8px;"
										>
											{#if selectedFormat === option.key}
												<span
													class="bg-white rounded-circle d-block"
													style="width: 8px; height: 8px;"
												></span>
											{/if}
										</span>
										<span
											class="fw-normal ms-1"
											class:text-success={selectedFormat === option.key}
											class:text-secondary={selectedFormat !== option.key}
										>
											{option.label}
										</span>
									</div>
								</label>
							{/each}
						</div>
					</div>

					<div class="form-check">
						<input
							class="form-check-input"
							type="checkbox"
							id="includeMedia"
							bind:checked={includeMedia}
							disabled={!isZipFormat}
						/>
						<label class="form-check-label" for="includeMedia">
							Include media in the export ({formattedMediaSize})
						</label>
					</div>

					<div
						class="alert alert-success border-success-subtle d-flex gap-2 align-items-start mb-0"
						role="alert"
					>
						<IconCircleCheckFilled size={16} class="flex-shrink-0 mt-1 text-success" />
						<p class="mb-0">
							Your export will include {objectCount} object{objectCount !== 1 ? 's' : ''}.
						</p>
					</div>
				</div>
			</div>
		</div>

		<!-- Right sidebar -->
		<div class="bg-white border rounded-4 p-4 flex-shrink-0" style="width: 277px;">
			<div class="d-flex flex-column gap-1">
				<div class="d-flex gap-2 align-items-start">
					<IconBulb size={16} class="flex-shrink-0 mt-1" />
					<p class="fw-semibold mb-0">What format should I choose?</p>
				</div>
				<div class="text-secondary fs-6">
					<p class="mb-2">
						CSV works with most tools — spreadsheets, databases, and data analysis software.
					</p>
					<p class="mb-2">
						JSON preserves more structure and is better for developers or custom integrations.
					</p>
					<p class="mb-0">
						ZIP contains separate CSV tables for each entity type — useful for archiving or sharing
						structured data.
					</p>
				</div>
			</div>
		</div>
	</div>
</section>

<!-- Sticky footer -->
<footer class="bg-white border-top py-3 px-4 sticky-bottom mx-n4" style="z-index: 1030;">
	<div class="d-flex align-items-center justify-content-end gap-3">
		{#if showSuccess}
			<div class="d-flex align-items-center gap-1">
				<IconMoodCheck size={16} stroke={1.5} class="text-success" />
				<span class="small text-success">{footerMessage}</span>
			</div>
		{:else if showError}
			<div class="d-flex align-items-center gap-1">
				<IconAlertCircle size={16} stroke={1.5} class="text-danger" />
				<span class="small text-danger">{footerMessage}</span>
			</div>
		{/if}
		<button
			type="button"
			class="btn btn-primary d-flex align-items-center gap-2"
			onclick={handleExport}
			disabled={exporting || !selectedFormat}
		>
			{#if exporting}
				<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
				<span>Exporting...</span>
			{:else}
				<IconDownload size={14} />
				<span>Export data</span>
			{/if}
		</button>
	</div>
</footer>
