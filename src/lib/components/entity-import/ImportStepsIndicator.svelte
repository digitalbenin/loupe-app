<script>
	let { currentStep = 0, labels = [] } = $props();
</script>

<div class="d-flex flex-wrap gap-2 mb-3">
	{#each labels as label, index (label)}
		<div
			class={`rounded-pill px-3 py-2 small fw-semibold ${index === currentStep ? 'bg-primary text-white' : 'bg-body-tertiary text-body-secondary'}`}
		>
			{index + 1}. {label}
		</div>
	{/each}
</div>
