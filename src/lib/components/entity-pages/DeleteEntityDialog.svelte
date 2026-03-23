<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let {
		open = $bindable(false),
		singular,
		loading = false,
		error = '',
		onConfirm = () => {},
		onCancel = () => {}
	} = $props();

	function handleCancel() {
		onCancel();
		open = false;
	}
</script>

<BaseAlertDialog bind:open>
	{#snippet title()}
		Delete {singular}?
	{/snippet}

	{#snippet description()}
		Are you sure you want to delete this {singular.toLowerCase()}? This action cannot be undone.
	{/snippet}

	<div class="mt-3">
		{#if error}
			<div class="alert alert-danger py-2">{error}</div>
		{/if}
	</div>

	{#snippet footer()}
		<BaseButton text="Cancel" class="btn btn-secondary" disabled={loading} onClick={handleCancel} />
		<BaseButton
			text="Delete"
			icon="trash"
			class="btn btn-danger"
			loading={loading}
			onClick={onConfirm}
		/>
	{/snippet}
</BaseAlertDialog>