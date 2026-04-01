<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let {
		open = $bindable(false),
		count = 0,
		singular,
		plural,
		loading = false,
		error = '',
		onConfirm = () => {},
		onCancel = () => {}
	} = $props();

	const itemLabel = $derived(count === 1 ? singular.toLowerCase() : plural.toLowerCase());

	function handleCancel() {
		onCancel();
		open = false;
	}
</script>

<BaseAlertDialog bind:open>
	{#snippet title()}
		Delete {count} {itemLabel}?
	{/snippet}

	{#snippet description()}
		Are you sure you want to delete the selected {itemLabel}? This action cannot be undone.
	{/snippet}

	<div class="mt-3">
		{#if error}
			<div class="alert alert-danger py-2">{error}</div>
		{/if}
	</div>

	{#snippet footer()}
		<BaseButton text="Cancel" class="btn btn-secondary" disabled={loading} onClick={handleCancel} />
		<BaseButton
			text="Delete selected"
			icon="trash"
			class="btn btn-danger"
			loading={loading}
			onClick={onConfirm}
		/>
	{/snippet}
</BaseAlertDialog>