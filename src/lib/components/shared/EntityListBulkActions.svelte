<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let {
		selectedCount = 0,
		singularLabel = 'record',
		pluralLabel = 'records',
		disabled = false,
		onDelete = () => {}
	} = $props();

	const selectionLabel = $derived(selectedCount === 1 ? singularLabel : pluralLabel);
</script>

<div class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex justify-content-between align-items-center gap-3 flex-wrap">
		<p class="mb-0 small text-body-secondary">
			<strong>{selectedCount}</strong> {selectionLabel} selected
		</p>
		<BaseButton
			class="btn btn-sm btn-outline-danger"
			icon="trash"
			text="Delete selected"
			disabled={disabled || !selectedCount}
			onClick={onDelete}
		/>
	</div>
</div>