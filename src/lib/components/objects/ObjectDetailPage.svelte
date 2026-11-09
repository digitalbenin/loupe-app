<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { IconInfoCircle, IconTimelineEvent } from '@tabler/icons-svelte';
	import { deleteEntity } from '$lib/api/entity-lifecycle.js';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import EntityDetailPage from '$lib/components/shared/EntityDetailPage.svelte';
	import EntityDetailScrollSpy from '$lib/components/shared/EntityDetailScrollSpy.svelte';
	import EntityDetailStickyFooter from '$lib/components/shared/EntityDetailStickyFooter.svelte';
	import EntityEditForm from '$lib/components/shared/EntityEditForm.svelte';
	import ObjectExportMenu from '$lib/components/objects/ObjectExportMenu.svelte';
	import ObjectProvenanceSection from '$lib/components/objects/ObjectProvenanceSection.svelte';

	let { data } = $props();

	let saveStatus = $state('idle');
	let saveMessage = $state('');
	let saving = $state(false);
	let deleteDialogOpen = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');
	let editForm = $state(null);

	const sections = [
		{
			key: 'object-info',
			label: 'Object info',
			iconComponent: IconInfoCircle,
			entityLabel: 'object'
		},
		{
			key: 'provenance-events',
			label: 'Provenance events',
			iconComponent: IconTimelineEvent,
			entityLabel: 'object'
		}
	];

	const activity = $derived({
		createdAt: data.record.createdAt
			? new Date(data.record.createdAt).toLocaleDateString('en-CA')
			: null,
		updatedAt: data.record.updatedAt
			? new Date(data.record.updatedAt).toLocaleDateString('en-CA')
			: null
	});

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
	{#snippet headerActions()}
		<ObjectExportMenu
			record={data.record}
			linkedEvents={data.linkedData?.linkedEvents ?? []}
			selectOptions={data.selectOptions ?? {}}
		/>
	{/snippet}

	{#snippet content()}
		<div class="py-4 pe-4 ps-0 d-flex flex-column gap-5">
			<section id="object-info" class="scroll-mt-3">
				<p class="mb-0 small lh-sm text-uppercase text-body" style="letter-spacing: 0.24px;">
					Object info
				</p>
				<EntityEditForm
					bind:this={editForm}
					record={data.record}
					config={data.config}
					entity={data.entity}
					selectOptions={data.selectOptions}
					projectId={data.projectId}
					showSaveButton={false}
				/>
			</section>
			<section id="provenance-events" class="scroll-mt-3">
				<ObjectProvenanceSection
					linkedEvents={data.linkedData?.linkedEvents ?? []}
					linkedDataError={data.linkedDataError}
					sourceId={data.record.id}
					projectId={data.projectId}
					selectOptions={data.selectOptions}
				/>
			</section>
		</div>
	{/snippet}

	{#snippet rightMenu()}
		<EntityDetailScrollSpy {sections} {activity} />
	{/snippet}

	{#snippet stickyFooter()}
		<EntityDetailStickyFooter
			deleteLabel="Delete object"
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
