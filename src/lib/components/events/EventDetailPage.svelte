<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { deleteEntity } from '$lib/api/entity-lifecycle.js';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import EntityDetailPage from '$lib/components/shared/EntityDetailPage.svelte';
	import EntityDetailStickyFooter from '$lib/components/shared/EntityDetailStickyFooter.svelte';
	import EntityEditForm from '$lib/components/shared/EntityEditForm.svelte';
	import LinkedObjectsSection from '$lib/components/events/LinkedObjectsSection.svelte';

	let { data } = $props();

	let saveStatus = $state('idle');
	let saveMessage = $state('');
	let saving = $state(false);
	let deleteDialogOpen = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');
	let editForm;

	async function handleSave() {
		saving = true;
		saveStatus = 'idle';
		const result = await editForm?.submit();
		if (result?.error) {
			saveStatus = 'error';
			saveMessage = result.error;
		} else {
			saveStatus = 'success';
			saveMessage = 'Changes saved!';
		}
		saving = false;
		setTimeout(() => {
			saveStatus = 'idle';
		}, 3000);
	}

	function openDeleteDialog() {
		deleteError = '';
		deleteDialogOpen = true;
	}

	async function handleConfirmDelete() {
		if (deleting) return;
		deleting = true;
		deleteError = '';
		const result = await deleteEntity(data.entity, data.record.id);
		if (result.error) {
			deleteError = result.error;
			deleting = false;
		} else {
			deleteDialogOpen = false;
			await goto(resolve(`/projects/${data.projectId}/${data.entity}`));
		}
	}
</script>

<EntityDetailPage {data}>
	{#snippet content()}
		<div class="p-4">
			<EntityEditForm
				bind:this={editForm}
				record={data.record}
				config={data.config}
				entity={data.entity}
				selectOptions={data.selectOptions}
				projectId={data.projectId}
				showSaveButton={false}
			/>
		</div>
	{/snippet}
	{#snippet extraSections()}
		<div class="row g-3">
			<div class="col-12">
				<LinkedObjectsSection
					linkedObjects={data.linkedData?.linkedObjects ?? []}
					linkedDataError={data.linkedDataError}
					eventId={data.record.id}
					projectId={data.projectId}
					selectOptions={data.selectOptions}
				/>
			</div>
		</div>
	{/snippet}
	{#snippet stickyFooter()}
		<EntityDetailStickyFooter
			deleteLabel="Delete event"
			onDelete={openDeleteDialog}
			onSave={handleSave}
			{saveStatus}
			{saveMessage}
			{saving}
		/>
	{/snippet}
</EntityDetailPage>

<DeleteEntityDialog
	bind:open={deleteDialogOpen}
	singular={data.config.singular}
	loading={deleting}
	error={deleteError}
	onConfirm={handleConfirmDelete}
	onCancel={() => {
		deleteDialogOpen = false;
	}}
/>
