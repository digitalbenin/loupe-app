<script>
	import { tick } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';
	import { importEntityMediaRecords } from '$lib/services/media-import.js';

	let {
		projectId,
		entity = '',
		entityDefinition = null,
		analysis = null,
		analyzeError = '',
		onBack = () => {},
		onChangeEntity = () => {},
		onReset = () => {}
	} = $props();

	let importing = $state(false);
	let importError = $state('');
	let importSuccess = $state(null);
	let importProgress = $state({
		completedFiles: 0,
		totalFiles: 0,
		currentFileName: null,
		recordTitle: null
	});

	const entityLabel = $derived(entityDefinition?.label?.toLowerCase() ?? 'records');
	const entitySingular = $derived(entityDefinition?.singular?.toLowerCase() ?? 'record');
	const importProgressPercent = $derived(
		importProgress.totalFiles
			? Math.min(100, Math.round((importProgress.completedFiles / importProgress.totalFiles) * 100))
			: 0
	);
	const canImport = $derived(Boolean(analysis?.readyFileCount));

	const groupedMatches = $derived(buildRecordGroups(analysis));

	function getRecordLabel(record) {
		return record?.title || record?.name || record?.id || 'Untitled record';
	}

	function getRecordSecondaryLabel(record) {
		if (!record) return '';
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
		if (!primaryMatch) return '';
		if (primaryMatch.type === 'inventoryNumber') return `Inventory number: ${primaryMatch.value}`;
		if (primaryMatch.type === 'title') return `Title: ${primaryMatch.value}`;
		return `Import media: ${primaryMatch.value}`;
	}

	async function scrollToImportProgress() {
		await tick();
		document.getElementById('media-import-progress')?.scrollIntoView({
			behavior: 'smooth',
			block: 'end'
		});
	}

	async function handleImport() {
		if (!canImport) {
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

			importProgress = { completedFiles: 0, totalFiles, currentFileName: null, recordTitle: null };
			await scrollToImportProgress();

			const result = await importEntityMediaRecords(projectId, entity, assignments, {
				onProgress: ({ completedFiles, currentFileName, recordTitle }) => {
					importProgress = { completedFiles, totalFiles, currentFileName, recordTitle };
				}
			});

			importSuccess = {
				entity,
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

<div class="d-flex flex-column gap-3">
	<div>
		<h2 class="h4 mb-2">Review matched {entityLabel}</h2>
		<p class="mb-0 text-body-secondary">
			Assets are grouped by {entitySingular} so you can confirm each match before import.
		</p>
	</div>

	{#if analyzeError}
		<div class="alert alert-danger mb-0">{analyzeError}</div>
	{:else if analysis}
		<div class="d-flex flex-wrap gap-3 small text-body-secondary">
			<span><strong>{groupedMatches.length}</strong> {entityLabel} matched</span>
			<span><strong>{analysis.readyFileCount}</strong> files ready</span>
			{#if analysis.droppedFileCount}
				<span><strong>{analysis.droppedFileCount}</strong> files dropped</span>
			{/if}
		</div>

		{#if groupedMatches.length > 0}
			<section class="p-3 d-flex flex-column gap-3">
				<h3 class="h5 mb-0">Matched {entityLabel}</h3>
				<div class="d-flex flex-column gap-3">
					{#each groupedMatches as group (group.key)}
						<article class="border rounded border-secondary-subtle p-3 d-flex flex-column gap-3">
							<div class="d-flex justify-content-between gap-2 align-items-start flex-wrap">
								<div class="d-flex flex-column gap-1">
									<h4 class="h6 mb-0">{group.recordLabel}</h4>
									{#if getRecordSecondaryLabel(group.record)}
										<div class="small text-body-secondary">
											{getRecordSecondaryLabel(group.record)}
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
			</section>
		{:else}
			<div class="alert alert-warning mb-0">
				No files matched any {entitySingular} import identifiers.
			</div>
		{/if}

		<section class="p-3 d-flex flex-column gap-3">
			<h3 class="h5 mb-0">Dropped files</h3>
			{#if analysis.droppedFiles.length === 0}
				<div class="alert alert-success mb-0">
					Every selected file matched at least one {entitySingular}.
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
						{#if entity && importProgress.recordTitle}
							<span>{ENTITY_CONFIG[entity].singular}: {importProgress.recordTitle}</span>
						{/if}
						{#if entity && importProgress.recordTitle && importProgress.currentFileName}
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
			</div>
		{/if}
	{/if}

	<div class="d-flex justify-content-between gap-2 flex-wrap">
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			icon="arrow-left"
			text="Back"
			onClick={onBack}
			disabled={importing}
		/>
		<div class="d-flex gap-2 flex-wrap ms-auto">
			{#if importSuccess}
				<BaseButton
					class="btn btn-sm btn-outline-secondary"
					icon="arrow-counterclockwise"
					text="Import another batch"
					onClick={onReset}
				/>
				<BaseButton
					class="btn btn-sm btn-primary"
					icon="list-ul"
					text={`Open ${entityLabel}`}
					onClick={() => goto(resolve(`/projects/${projectId}/${importSuccess.entity}`))}
				/>
			{:else}
				<BaseButton
					class="btn btn-sm btn-primary"
					icon="database-add"
					text={importing ? 'Importing...' : 'Confirm import'}
					onClick={handleImport}
					disabled={importing || !canImport}
					loading={importing}
				/>
			{/if}
		</div>
	</div>
</div>
