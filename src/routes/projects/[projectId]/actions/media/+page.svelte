<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import BaseBadge from '$lib/components/base/BaseBadge.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/entity-pages/EntityPageHeader.svelte';
	import { importObjectMediaRecords } from '$lib/entities/actions.js';
	import { analyzeObjectMediaImport, getFileLabel } from '$lib/utils/media-import.js';

	let { data } = $props();

	const stepLabels = ['Select assets', 'Review preview', 'Confirm import'];

	let currentStep = $state(0);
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
		objectTitle: null
	});

	const canContinueToConfirmation = $derived(Boolean(analysis?.readyFileCount) && !analyzeError);
	const importProgressPercent = $derived(
		importProgress.totalFiles
			? Math.min(100, Math.round((importProgress.completedFiles / importProgress.totalFiles) * 100))
			: 0
	);

	function resetResults() {
		analysis = null;
		analyzeError = '';
		importError = '';
		importSuccess = null;
		importProgress = {
			completedFiles: 0,
			totalFiles: 0,
			currentFileName: null,
			objectTitle: null
		};
	}

	function handleSelection(event) {
		selectedFiles = Array.from(event.currentTarget.files ?? []);
		resetResults();
	}

	function openPicker(id) {
		document.getElementById(id)?.click();
	}

	async function handleAnalyze() {
		if (!selectedFiles.length) {
			analyzeError = 'Select one or more files or a folder before continuing.';
			return;
		}

		if (data.objectsError) {
			analyzeError = data.objectsError;
			return;
		}

		analyzing = true;
		analyzeError = '';
		importError = '';

		try {
			analysis = analyzeObjectMediaImport(selectedFiles, data.objects);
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

	function goToConfirmationStep() {
		if (!canContinueToConfirmation) {
			return;
		}

		importError = '';
		currentStep = 2;
	}

	async function handleImport() {
		if (!analysis?.readyObjects?.length) {
			importError = 'No matched assets are ready to import.';
			return;
		}

		importing = true;
		importError = '';
		importSuccess = null;

		try {
			const assignments = analysis.readyObjects.map((entry) => ({
				objectId: entry.object.id,
				objectTitle: entry.object.title,
				currentMedia: entry.object.media ?? [],
				files: entry.files.map((item) => item.file)
			}));

			importProgress = {
				completedFiles: 0,
				totalFiles: assignments.reduce((sum, entry) => sum + entry.files.length, 0),
				currentFileName: null,
				objectTitle: null
			};

			const result = await importObjectMediaRecords(data.projectId, assignments, {
				onProgress: ({ completedFiles, totalFiles, currentFileName, objectTitle }) => {
					importProgress = {
						completedFiles,
						totalFiles,
						currentFileName,
						objectTitle
					};
				}
			});
			importSuccess = {
				objects: result.length,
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
		selectedFiles = [];
		resetResults();
	}
</script>

<svelte:head>
	<title>Import Media</title>
</svelte:head>

<EntityPageHeader eyebrow="Actions" title="Import Media" icon="images">
	
</EntityPageHeader>

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-3">
		<div class="d-flex flex-wrap gap-2">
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
						Choose multiple files or an entire folder. Each asset is matched against the object
						inventory Number or media values attached on the origin CSV, if imported. Non-matching files are dropped.
					</p>
					<ul class="mb-0 text-body-secondary ps-3">
						<li>Supported files: images, videos, and audio.</li>
						<li>Matching is exact, case-insensitive, and based on substrings in the asset filename.</li>
					</ul>
				</div>

				{#if data.objectsError}
					<div class="alert alert-danger mb-0">{data.objectsError}</div>
				{:else if data.objects.length === 0}
					<div class="alert alert-warning mb-0">No objects are available in this project.</div>
				{:else}
					<div class="row g-3 d-flex flex-row align-items-start">
						<div class="flex-shrink-1" style="width: fit-content;">
							<input
								id="media-import-files"
								class="d-none"
								type="file"
								accept="image/*,video/*,audio/*"
								multiple
								onchange={handleSelection}
							/>
							<button
								type="button"
								class="btn btn-outline-primary btn-sm d-flex align-items-center justify-content-center gap-2 py-3"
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
								accept="image/*,video/*,audio/*"
								multiple
								webkitdirectory
								directory
								onchange={handleSelection}
							/>
							<button
								type="button"
								class="btn btn-outline-primary btn-sm d-flex align-items-center justify-content-center gap-2 py-3"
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

				<div class="d-flex justify-content-end">
					<BaseButton
						class="btn btn-sm btn-primary"
						icon="images"
						text={analyzing ? 'Analyzing assets...' : 'Preview import'}
						onClick={handleAnalyze}
					disabled={
						analyzing ||
						!!data.objectsError ||
						!data.objects.length ||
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
						Matched files are ready for import. Unmatched or ambiguous files are dropped.
					</p>
				</div>

				{#if analyzeError}
					<div class="alert alert-danger mb-0">{analyzeError}</div>
				{:else if analysis}
					<div class="d-flex flex-wrap gap-2">
						<BaseBadge customClass="badge bg-primary-subtle text-primary" text={`${analysis.readyFileCount} ready`} />
						<BaseBadge customClass="badge bg-secondary-subtle text-secondary" text={`${analysis.readyObjects.length} objects matched`} />
						<BaseBadge customClass="badge bg-danger-subtle text-danger" text={`${analysis.droppedFileCount} dropped`} />
					</div>

					{#if analysis.readyObjects.length === 0}
						<div class="alert alert-warning mb-0">No assets matched the current objects.</div>
					{:else}
						<div class="d-flex flex-column gap-3">
							{#each analysis.readyObjects as entry (entry.object.id)}
								<section class="border rounded border-secondary-subtle p-3 d-flex flex-column gap-3">
									<div class="d-flex flex-wrap justify-content-between gap-2 align-items-start">
										<div>
											<h3 class="h5 mb-1">{entry.object.title}</h3>
											<p class="mb-0 text-body-secondary small">
												Inventory: {entry.object.inventoryNumber || '—'}
											</p>
										</div>
										<BaseBadge
											customClass="badge bg-primary-subtle text-primary"
											text={`${entry.files.length} assets`}
										/>
									</div>

									<div class="d-flex flex-wrap gap-3">
										{#each entry.files as item (`${entry.object.id}-${item.file.name}`)}
											<div class="border rounded border-secondary-subtle p-2 d-flex flex-column gap-2" style="width: 140px;">
												<div class="d-flex justify-content-center">
													<AssetViewer file={item.file} />
												</div>
												<div class="small">
													<div class="fw-semibold text-break">{getFileLabel(item.file)}</div>
													<div class="text-body-secondary text-break">
														{item.matchedBy.map((match) => `${match.type}: ${match.value}`).join(' | ')}
													</div>
												</div>
											</div>
										{/each}
									</div>
								</section>
							{/each}
						</div>
					{/if}

					{#if analysis.droppedFiles.length}
						<section class="border rounded border-danger-subtle p-3 d-flex flex-column gap-2">
							<h3 class="h5 mb-0">Dropped files</h3>
							<div class="table-responsive">
								<table class="table align-middle mb-0">
									<thead>
										<tr>
											<th>File</th>
											<th>Reason</th>
										</tr>
									</thead>
									<tbody>
										{#each analysis.droppedFiles as item (`dropped-${item.file.name}`)}
											<tr>
												<td class="text-break">{getFileLabel(item.file)}</td>
												<td>{item.reason}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						</section>
					{/if}
				{/if}

				<div class="d-flex justify-content-between gap-2">
					<BaseButton class="btn btn-sm btn-outline-secondary" icon="arrow-left" text="Back" onClick={goToSelectionStep} />
					<BaseButton
						class="btn btn-sm btn-primary"
						icon="arrow-right"
						iconPosition="right"
						text="Continue to confirmation"
						onClick={goToConfirmationStep}
						disabled={!canContinueToConfirmation}
					/>
				</div>
			</div>
		{:else}
			<div class="d-flex flex-column gap-3">
				<div>
					<h2 class="h4 mb-2">Confirm media import</h2>
					<p class="mb-0 text-body-secondary">
						This will copy matched assets into OPFS and append them to the corresponding object media fields.
					</p>
				</div>

				<div class="row g-3">
					<div class="col-12 col-lg-4">
						<div class="border rounded border-secondary-subtle p-3 h-100">
							<p class="text-uppercase small fw-semibold text-body-secondary mb-2">Selected files</p>
							<p class="mb-0">{selectedFiles.length}</p>
						</div>
					</div>
					<div class="col-12 col-lg-4">
						<div class="border rounded border-secondary-subtle p-3 h-100">
							<p class="text-uppercase small fw-semibold text-body-secondary mb-2">Ready to import</p>
							<p class="mb-0">{analysis?.readyFileCount ?? 0}</p>
						</div>
					</div>
					<div class="col-12 col-lg-4">
						<div class="border rounded border-secondary-subtle p-3 h-100">
							<p class="text-uppercase small fw-semibold text-body-secondary mb-2">Dropped</p>
							<p class="mb-0">{analysis?.droppedFileCount ?? 0}</p>
						</div>
					</div>
				</div>

				{#if importing}
					<div class="border rounded border-secondary-subtle p-3 d-flex flex-column gap-2 bg-body-tertiary">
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
						{#if importProgress.objectTitle || importProgress.currentFileName}
							<p class="mb-0 small text-body-secondary">
								{#if importProgress.objectTitle}
									<span>Object: {importProgress.objectTitle}</span>
								{/if}
								{#if importProgress.objectTitle && importProgress.currentFileName}
									<span> · </span>
								{/if}
								{#if importProgress.currentFileName}
									<span>File: {importProgress.currentFileName}</span>
								{/if}
							</p>
						{/if}
					</div>
				{/if}

				<div class="table-responsive border border-secondary-subtle rounded">
					<table class="table align-middle mb-0">
						<thead>
							<tr>
								<th>Object</th>
								<th>Inventory Number</th>
								<th>Assets</th>
							</tr>
						</thead>
						<tbody>
							{#each analysis?.readyObjects ?? [] as entry (entry.object.id)}
								<tr>
									<td>{entry.object.title}</td>
									<td>{entry.object.inventoryNumber || '—'}</td>
									<td>{entry.files.length}</td>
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
						Imported {importSuccess.files} assets across {importSuccess.objects} objects.
					</div>
				{/if}

				<div class="d-flex justify-content-between gap-2 flex-wrap">
					<BaseButton
						class="btn btn-sm btn-outline-secondary"
						icon="arrow-left"
						text="Back to preview"
						onClick={() => {
							currentStep = 1;
							importError = '';
						}}
						disabled={importing}
					/>
					<div class="d-flex gap-2 flex-wrap">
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
								text="Open objects"
								onClick={() => goto(resolve(`/projects/${data.projectId}/objects`))}
							/>
						{:else}
							<BaseButton
								class="btn btn-sm btn-primary"
								icon="database-add"
								text={importing ? 'Importing...' : 'Confirm import'}
								onClick={handleImport}
								disabled={importing}
								loading={importing}
							/>
						{/if}
					</div>
				</div>
			</div>
		{/if}
	</div>
</section>