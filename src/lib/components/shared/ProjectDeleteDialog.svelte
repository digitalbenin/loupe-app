<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseInput from '$lib/components/base/BaseInput.svelte';

	let {
		open = $bindable(false),
		projectTitle = '',
		confirmation = $bindable(''),
		loading = false,
		error = '',
		onConfirm = () => {},
		onCancel = () => {}
	} = $props();

	let deleteEnabled = $derived(confirmation.trim() === projectTitle && !loading);
</script>

<BaseAlertDialog bind:open>
	{#snippet title()}
		Delete project
	{/snippet}

	{#snippet description()}
		This removes the project, all related entities and relations, and every stored asset.
	{/snippet}

	<div class="d-flex flex-column gap-3">
		<p class="mb-0 text-body-secondary">
			Type <strong>{projectTitle}</strong> to confirm permanent deletion.
		</p>

		<div>
			<label class="form-label fw-semibold" for="project-delete-confirmation">Project title</label>
			<BaseInput
				id="project-delete-confirmation"
				bind:value={confirmation}
				placeholder={projectTitle}
				customClass="w-100"
			/>
		</div>

		{#if error}
			<div class="alert alert-danger mb-0">{error}</div>
		{/if}
	</div>

	{#snippet footer()}
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			text="Cancel"
			onClick={onCancel}
			disabled={loading}
		/>
		<BaseButton
			class="btn btn-sm btn-danger"
			icon="trash3"
			text={loading ? 'Deleting...' : 'Delete project'}
			onClick={onConfirm}
			disabled={!deleteEnabled}
			loading={loading}
		/>
	{/snippet}
</BaseAlertDialog>