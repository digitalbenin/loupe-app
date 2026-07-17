<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		IconChevronDown,
		IconDownload,
		IconInfoCircle,
		IconTimelineEvent
	} from '@tabler/icons-svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import { deleteEntity } from '$lib/api/entity-lifecycle.js';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import EntityDetailPage from '$lib/components/shared/EntityDetailPage.svelte';
	import EntityDetailRightMenu from '$lib/components/shared/EntityDetailRightMenu.svelte';
	import EntityDetailStickyFooter from '$lib/components/shared/EntityDetailStickyFooter.svelte';
	import EntityEditForm from '$lib/components/shared/EntityEditForm.svelte';
	import LinkedEventsSection from '$lib/components/shared/LinkedEventsSection.svelte';

	let { data } = $props();

	let activeTab = $state('info');
	let saveStatus = $state('idle');
	let saveMessage = $state('');
	let saving = $state(false);
	let deleteDialogOpen = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');
	let editForm;

	const tabs = [
		{ key: 'info', label: 'Object info', iconComponent: IconInfoCircle, entityLabel: 'object' },
		{
			key: 'events',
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

	function handleTabChange(key) {
		activeTab = key;
	}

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
		<BaseDropdownMenu
			triggerClass="btn btn-sm btn-secondary d-flex align-items-center gap-2"
			contentProps={{ style: 'min-width: 160px;' }}
			side="bottom"
			align="end"
		>
			{#snippet trigger()}
				<IconDownload size={14} stroke={1.5} />
				<span>Export object</span>
				<IconChevronDown size={14} stroke={1.5} />
			{/snippet}
			{#snippet children({ close })}
				<button
					class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
					onclick={() => {
						close();
						// TODO: implement export functionality
					}}
				>
					<IconDownload size={14} stroke={1.5} />
					Export object
				</button>
			{/snippet}
		</BaseDropdownMenu>
	{/snippet}

	{#snippet content()}
		<div class="p-4">
			{#if activeTab === 'info'}
				<EntityEditForm
					bind:this={editForm}
					record={data.record}
					config={data.config}
					entity={data.entity}
					selectOptions={data.selectOptions}
					projectId={data.projectId}
					showSaveButton={false}
				/>
			{:else if activeTab === 'events'}
				<LinkedEventsSection
					entityType="objects"
					linkedEvents={data.linkedData?.linkedEvents ?? []}
					linkedDataError={data.linkedDataError}
					sourceId={data.record.id}
					projectId={data.projectId}
					selectOptions={data.selectOptions}
				/>
			{/if}
		</div>
	{/snippet}

	{#snippet rightMenu()}
		<EntityDetailRightMenu {tabs} {activeTab} onTabChange={handleTabChange} {activity} />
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
