<script>
	/**
	 * @type {{
	 *   title: string
	 *   progress: { label?: string, detail?: string, percent?: number } | null
	 * }}
	 */
	let { title, progress } = $props();

	const percent = $derived(Math.max(0, Math.min(100, Math.round(Number(progress?.percent ?? 0)))));
</script>

{#if progress}
	<section class="card border-secondary-subtle mb-0">
		<div class="card-body d-flex flex-column gap-2">
			<div class="d-flex justify-content-between gap-3 align-items-center flex-wrap">
				<div>
					<p class="mb-1 fw-semibold">{title}</p>
					{#if progress.label}
						<p class="mb-0 text-body-secondary small">{progress.label}</p>
					{/if}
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
			{#if progress.detail}
				<p class="mb-0 small text-body-secondary">{progress.detail}</p>
			{/if}
		</div>
	</section>
{/if}
