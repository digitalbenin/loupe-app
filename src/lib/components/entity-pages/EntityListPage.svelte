<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import DeleteEntityDialog from './DeleteEntityDialog.svelte';
	import EntityListTable from './EntityListTable.svelte';
	import EntityPageHeader from './EntityPageHeader.svelte';
	import { deleteEntityRecord } from '$lib/entities/actions.js';

	let { data } = $props();

	let isDeleting = $state(false);
	let recordToDelete = $state(null);
	let showDeleteDialog = $state(false);
	let deleteError = $state('');

	const fieldLabels = $derived(
		Object.fromEntries(data.config.fields.map((field) => [field.name, field.label]))
	);

	function labelFor(column) {
		return (
			fieldLabels[column] ??
			column.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase())
		);
	}

	function formatValue(value) {
		if (value == null || value === '') {
			return '—';
		}

		if (value instanceof Date) {
			return value.toLocaleString();
		}

		// Handle ISO date strings
		if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
			return new Date(value).toLocaleString();
		}

		if (Array.isArray(value)) {
			return value.join(', ');
		}

		if (typeof value === 'object') {
			return JSON.stringify(value);
		}

		return value;
	}

	async function handleDelete() {
		if (!recordToDelete) return;
		isDeleting = true;
		deleteError = '';

		try {
			await deleteEntityRecord(data.entity, recordToDelete.id);
			await invalidateAll();
			showDeleteDialog = false;
			recordToDelete = null;
		} catch (error) {
			deleteError = error.message || String(error);
		} finally {
			isDeleting = false;
		}
	}

	function promptDelete(record) {
		deleteError = '';
		recordToDelete = record;
		showDeleteDialog = true;
	}

	function handleOpen(record) {
		goto(resolve(`/projects/${data.projectId}/${data.entity}/${record.id}`));
	}

	function handleCancelDelete() {
		deleteError = '';
		recordToDelete = null;
		showDeleteDialog = false;
	}
</script>

<svelte:head>
	<title>{data.config.label}</title>
</svelte:head>

<EntityPageHeader eyebrow={data.config.label} title={data.config.label} icon={data.config.icon}>
	{#snippet actions()}
		<BaseButton
			class="btn btn-sm btn-primary"
			icon="plus-circle"
			text={`Create ${data.config.singular}`}
			onClick={() => goto(resolve(`/projects/${data.projectId}/${data.entity}/create`))}
		/>
	{/snippet}
</EntityPageHeader>

{#if data.listError}
	<div class="alert alert-danger">{data.listError}</div>
{:else if data.records.length === 0}
	<div class="card border-secondary-subtle">
		<div class="card-body">
			<h2 class="h4">No {data.config.label.toLowerCase()} yet.</h2>
			<p class="mb-0 text-body-secondary">Create the first record for this project.</p>
		</div>
	</div>
{:else}
	<EntityListTable
		records={data.records}
		listColumns={data.config.listColumns}
		{labelFor}
		{formatValue}
		titleField={data.config.titleField}
		showMediaPreview={data.config.fields.some((field) => field.name === 'media')}
		onOpen={handleOpen}
		onDelete={promptDelete}
	/>
{/if}

<DeleteEntityDialog
	bind:open={showDeleteDialog}
	singular={data.config.singular}
	loading={isDeleting}
	error={deleteError}
	onConfirm={handleDelete}
	onCancel={handleCancelDelete}
/>
