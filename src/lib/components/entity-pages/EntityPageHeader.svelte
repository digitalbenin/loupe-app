<script>
	let { eyebrow, title, icon, actions } = $props();
</script>

<section
	class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3"
>
	<div class="d-flex flex-column gap-2">
		<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">{eyebrow}</p>
		<h1 class="mb-0 d-inline-flex align-items-center gap-2 fs-2 fw-bold">
			<span
				class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center p-3 lh-1"
			>
				<i class={`bi bi-${icon}`}></i>
			</span>
			{title}
		</h1>
	</div>

	{#if actions}
		<div class="d-flex flex-wrap gap-2">
			{@render actions()}
		</div>
	{/if}
</section>