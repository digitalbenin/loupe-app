<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import EntityDetailPage from '$lib/components/shared/EntityDetailPage.svelte';
	import EntityDetailStickyFooter from '$lib/components/shared/EntityDetailStickyFooter.svelte';
	import EntityEditForm from '$lib/components/shared/EntityEditForm.svelte';

	let { data } = $props();

	let saving = $state(false);
	let saveStatus = $state('idle');
	let saveMessage = $state('');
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
			saveMessage = 'Created successfully!';
			await goto(resolve(`/projects/${data.projectId}/${data.entity}/${result.data.id}`));
		}
		saving = false;
		setTimeout(() => {
			saveStatus = 'idle';
		}, 3000);
	}
</script>

<EntityDetailPage {data}>
	{#snippet content()}
		<div class="p-4">
			<div class="row">
				<div class="col-12 col-lg-10">
					<EntityEditForm
						bind:this={editForm}
						mode="create"
						config={data.config}
						entity={data.entity}
						selectOptions={data.selectOptions}
						projectId={data.projectId}
						showSaveButton={false}
					/>
				</div>
			</div>
		</div>
	{/snippet}
	{#snippet stickyFooter()}
		<EntityDetailStickyFooter
			saveLabel="Create {data.config.singular}"
			onSave={handleSave}
			{saveStatus}
			{saveMessage}
			{saving}
		/>
	{/snippet}
</EntityDetailPage>
