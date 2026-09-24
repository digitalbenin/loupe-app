<script>
	import BaseButton from './BaseButton.svelte';

	let {
		isOpen = $bindable(),
		closeDisabled = false,
		header = $bindable(),
		body = $bindable(),
		actions = $bindable(),
		size = 'md', // sm, md, lg, xl
		dialogClass = '',
		dialogStyle = '',
		contentStyle = ''
	} = $props();

	function closeModal() {
		if (closeDisabled) {
			return;
		}

		isOpen = false;
	}

	// Close modal on escape key press
	function handleKeydown(event) {
		if (event.key === 'Escape' && isOpen) {
			closeModal();
		}
	}
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
	<div
		class="modal-backdrop fade show"
		onclick={closeModal}
		onkeydown={handleKeydown}
		aria-hidden="true"
	></div>
	<div
		class="modal fade show"
		tabindex="-1"
		role="dialog"
		aria-modal="true"
		style="display: block;"
	>
		<div
			class="modal-dialog modal-dialog-scrollable modal-{size} {dialogClass}"
			role="document"
			style={dialogStyle}
		>
			<div class="modal-content" style={contentStyle}>
				<div class="modal-header">
					<div class="modal-title h5" style="font-family: var(--bs-font-sans-serif);">
						{@render header()}
					</div>
					<BaseButton
						icon="x"
						onClick={closeModal}
						class="btn-close"
						disabled={closeDisabled}
					/>
				</div>

				<div class="modal-body">
					{@render body()}
				</div>

				<div class="modal-footer">
					{@render actions()}
				</div>
			</div>
		</div>
	</div>
{/if}
