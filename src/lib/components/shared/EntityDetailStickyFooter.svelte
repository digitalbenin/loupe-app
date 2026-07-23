<script>
	import {
		IconTrash,
		IconDeviceFloppy,
		IconMoodCheck,
		IconAlertCircle
	} from '@tabler/icons-svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import ActionFooter from './ActionFooter.svelte';

	let {
		deleteLabel = 'Delete',
		onDelete = null,
		onSave = () => {},
		saveLabel = 'Save changes',
		saveStatus = 'idle',
		saveMessage = '',
		saving = false
	} = $props();

	const showSuccess = $derived(saveStatus === 'success');
	const showError = $derived(saveStatus === 'error');
</script>

<ActionFooter rightClass="gap-3">
	{#snippet left()}
		{#if onDelete}
			<BaseButton
				class="btn btn-sm btn-outline-danger"
				iconComponent={IconTrash}
				text={deleteLabel}
				onClick={onDelete}
			/>
		{/if}
	{/snippet}
	{#snippet right()}
		{#if showSuccess}
			<div class="d-flex align-items-center gap-1">
				<IconMoodCheck size={16} stroke={1.5} class="text-success" />
				<span class="small text-success">{saveMessage || 'Changes saved!'}</span>
			</div>
		{:else if showError}
			<div class="d-flex align-items-center gap-1">
				<IconAlertCircle size={16} stroke={1.5} class="text-danger" />
				<span class="small text-danger">{saveMessage || 'Something went wrong.'}</span>
			</div>
		{/if}
		<BaseButton
			class="btn btn-sm btn-primary"
			iconComponent={IconDeviceFloppy}
			text={saveLabel}
			loading={saving}
			onClick={onSave}
		/>
	{/snippet}
</ActionFooter>
