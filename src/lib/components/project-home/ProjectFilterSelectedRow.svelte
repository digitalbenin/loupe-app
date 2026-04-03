<script>
	let { text = '', onRemove = null } = $props();

	function handleRemove(event) {
		event.stopPropagation();
		event.preventDefault();
		onRemove?.();
	}
</script>

<div class="w-100 d-flex align-items-center justify-content-between gap-2 rounded px-2 py-1 bg-primary-subtle">
	<span class="text-black text-break">{text}</span>
	{#if onRemove}
		<button
			type="button"
			aria-label="Remove selected value"
			class="btn btn-sm btn-outline-secondary rounded-circle p-0 d-inline-flex align-items-center justify-content-center flex-shrink-0"
			style="width: 1.25rem; height: 1.25rem;"
			onclick={handleRemove}
		>
			<i class="bi bi-x"></i>
		</button>
	{/if}
</div>
