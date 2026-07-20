<script>
	let { currentStep = 0, stepLabels = [] } = $props();

	const labels = $derived(stepLabels);
</script>

<div class="d-flex flex-wrap gap-5">
	{#each labels as label, index (label)}
		<div class="d-flex gap-2 align-items-center me-5">
			<div
				class="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0 small fw-semibold"
				style="width: 32px; height: 32px;"
				class:bg-success={index <= currentStep}
				class:border={index > currentStep}
				class:border-secondary-subtle={index > currentStep}
				class:bg-gray-200={index > currentStep}
				class:text-white={index <= currentStep}
				class:text-gray-800={index > currentStep}
			>
				{index + 1}
			</div>
			<span class="small fw-semibold text-black">{label}</span>
		</div>
	{/each}
</div>
