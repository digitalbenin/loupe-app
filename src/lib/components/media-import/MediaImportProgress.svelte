<script>
	let { completed = 0, total = 0, percent = 0, recordTitle = '', currentFileName = '' } = $props();
</script>

<div class="border rounded border-secondary-subtle p-3 d-flex flex-column gap-2 bg-body-tertiary">
	<div class="d-flex justify-content-between gap-3 align-items-center flex-wrap">
		<div>
			<p class="mb-1 fw-semibold">Import progress</p>
			<p class="mb-0 text-body-secondary small">
				{completed} / {total} files copied
			</p>
		</div>
		<div class="fw-semibold">{percent}%</div>
	</div>
	<div
		class="progress"
		role="progressbar"
		aria-valuenow={percent}
		aria-valuemin="0"
		aria-valuemax="100"
	>
		<div
			class="progress-bar progress-bar-striped progress-bar-animated"
			style={`width: ${percent}%`}
		></div>
	</div>
	{#if recordTitle || currentFileName}
		<p class="mb-0 small text-body-secondary">
			{#if recordTitle}
				<span>{recordTitle}</span>
			{/if}
			{#if recordTitle && currentFileName}
				<span> · </span>
			{/if}
			{#if currentFileName}
				<span>File: {currentFileName}</span>
			{/if}
		</p>
	{/if}
</div>
