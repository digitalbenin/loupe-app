<script>
	import { Dialog } from 'bits-ui';
	import { IconDownload, IconFileTypePdf } from '@tabler/icons-svelte';
	import { onDestroy, tick } from 'svelte';
	import { countProjectObjects } from '$lib/api/projects.js';
	import { sanitizeFileNameSegment } from '$lib/utils/file-name.js';

	let { projectId, projectTitle } = $props();

	let open = $state(false);
	let stage = $state('checking');
	let completed = $state(0);
	let total = $state(0);
	let errorMessage = $state('');
	let downloadUrl = $state('');
	let dialogTitle = $state(null);
	let controller;

	const downloadName = $derived(`${sanitizeFileNameSegment(projectTitle)}-object-reports.pdf`);
	const generating = $derived(
		stage === 'preparing' || stage === 'rendering' || stage === 'finalizing'
	);
	const finalizing = $derived(stage === 'finalizing');
	const progressWidth = $derived(total ? `${(completed / total) * 100}%` : '0%');

	function releaseExport() {
		controller?.abort();
		if (downloadUrl) {
			URL.revokeObjectURL(downloadUrl);
			downloadUrl = '';
		}
	}

	async function loadProjectCount() {
		const job = new AbortController();
		controller = job;
		stage = 'checking';
		errorMessage = '';
		completed = 0;
		total = 0;

		const result = await countProjectObjects(projectId);
		if (job.signal.aborted) return;
		if (result.error) {
			errorMessage = result.error;
			stage = 'error';
		} else {
			total = result.data ?? 0;
			stage = 'idle';
		}
	}

	async function generate() {
		if (stage !== 'idle' || !total) return;
		const job = new AbortController();
		controller = job;
		// Move focus before the Generate PDF button leaves the dialog.
		dialogTitle?.focus();
		stage = 'preparing';

		try {
			const { generateCombinedObjectReport } =
				await import('$lib/services/combined-object-report.js');
			const file = await generateCombinedObjectReport(projectId, {
				signal: job.signal,
				onProgress(progress) {
					stage = progress.stage;
					completed = progress.completed;
					total = progress.total;
				}
			});
			if (job.signal.aborted) return;
			downloadUrl = URL.createObjectURL(file);
			stage = 'ready';
		} catch (error) {
			if (job.signal.aborted) return;
			errorMessage = error instanceof Error ? error.message : 'Could not generate the PDF.';
			stage = 'error';
		}
	}

	function setOpen(nextOpen) {
		open = nextOpen;
		if (nextOpen) loadProjectCount();
		else releaseExport();
	}

	function downloadPdf() {
		const link = document.createElement('a');
		link.href = downloadUrl;
		link.download = downloadName;
		document.body.append(link);
		link.click();
		link.remove();
	}

	onDestroy(releaseExport);
</script>

<Dialog.Root bind:open={() => open, setOpen}>
	<Dialog.Trigger class="btn btn-sm btn-secondary d-flex gap-2 align-items-center">
		<IconFileTypePdf size={16} aria-hidden="true" />
		Export all objects as PDF
	</Dialog.Trigger>

	<Dialog.Portal>
		<Dialog.Overlay class="modal-backdrop show" />
		<Dialog.Content
			class="modal d-block"
			onInteractOutside={(event) => event.preventDefault()}
			onOpenAutoFocus={async (event) => {
				event.preventDefault();
				await tick();
				dialogTitle?.focus();
			}}
		>
			<div class="modal-dialog modal-dialog-centered">
				<div class="modal-content">
					<div class="modal-header">
						<Dialog.Title
							bind:ref={dialogTitle}
							class="modal-title fs-5"
							tabindex={-1}
							style="outline: none"
						>
							Export all objects as PDF
						</Dialog.Title>
						<Dialog.Close class="btn-close" aria-label="Close"></Dialog.Close>
					</div>

					<div class="modal-body">
						<Dialog.Description class="text-body-secondary">
							Create a single PDF with the metadata and provenance report for every object in this
							project. You can download it when generation is complete.
						</Dialog.Description>
						{#if total > 1000 && stage !== 'ready'}
							<div class="alert alert-warning" role="alert">
								This project has more than 1,000 objects. Generating the PDF may take a long time
								and could crash the app.
							</div>
						{/if}
						{#if stage === 'error'}
							<p class="alert alert-danger mb-0" role="alert">{errorMessage}</p>
						{:else if stage === 'checking'}
							<p class="mb-0 small" role="status">Counting objects…</p>
						{:else if stage === 'idle' && total === 0}
							<p class="mb-0 small">This project has no objects to export.</p>
						{:else if generating || stage === 'ready'}
							<div class="d-flex flex-column gap-2 mt-4">
								<p class="mb-0 small" aria-live={stage === 'rendering' ? 'off' : 'polite'}>
									{#if stage === 'preparing'}
										Preparing export…
									{:else if stage === 'rendering'}
										Rendering {completed} of {total} objects…
									{:else if stage === 'finalizing'}
										Finalizing PDF…
									{:else}
										PDF ready. {total} {total === 1 ? 'object' : 'objects'} included.
									{/if}
								</p>
								<div
									class="progress"
									style:--bs-progress-height="1rem"
									role="progressbar"
									aria-label="PDF export progress"
									aria-valuemin="0"
									aria-valuemax={total || 1}
									aria-valuenow={finalizing ? undefined : completed}
								>
									<div
										class={[
											'progress-bar bg-primary',
											finalizing && 'progress-bar-striped progress-bar-animated'
										]}
										style:width={progressWidth}
									></div>
								</div>
							</div>
						{/if}
					</div>

					<div class="modal-footer">
						<Dialog.Close class="btn btn-secondary">
							{generating ? 'Cancel' : 'Close'}
						</Dialog.Close>
						{#if stage === 'checking' || stage === 'idle'}
							<button
								type="button"
								class="btn btn-primary"
								disabled={stage === 'checking' || total === 0}
								onclick={generate}
							>
								Generate PDF
							</button>
						{:else if downloadUrl}
							<button
								type="button"
								class="btn btn-primary d-flex gap-2 align-items-center"
								onclick={downloadPdf}
							>
								<IconDownload size={16} aria-hidden="true" />
								Download PDF
							</button>
						{/if}
					</div>
				</div>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
