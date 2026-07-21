<script>
	let { label = '', onOpen = () => {}, children, extra } = $props();

	function handleKeydown(event) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onOpen();
		}
	}
</script>

<div class="d-flex flex-column gap-1">
	<div class="d-flex justify-content-between align-items-center">
		<span class="small fw-semibold">{label}</span>
		{@render extra?.()}
	</div>
	<div
		role="button"
		tabindex="0"
		class="border rounded px-2 py-2 d-flex flex-column align-items-start gap-1 bg-body"
		onclick={onOpen}
		onkeydown={handleKeydown}
	>
		{@render children?.()}
	</div>
</div>
