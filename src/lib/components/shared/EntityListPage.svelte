<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	import BasePagination from '$lib/components/base/BasePagination.svelte';
	import CombinedObjectReportDialog from '$lib/components/objects/CombinedObjectReportDialog.svelte';
	import { getFieldOptionLabel } from '$lib/config/entities.js';
	import { formatEdtfValueForDisplay } from '$lib/utils/edtf.js';
	import DeleteEntitiesDialog from '$lib/components/shared/DeleteEntitiesDialog.svelte';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import EntityListHeader from '$lib/components/shared/EntityListHeader.svelte';
	import EntityListBulkActions from '$lib/components/shared/EntityListBulkActions.svelte';
	import EntityListTable from '$lib/components/shared/EntityListTable.svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EmptySet from '$lib/components/project-home/EmptySet.svelte';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';
	import { deleteEntity, deleteEntities } from '$lib/api/entity-lifecycle.js';
	import { watch, Debounced } from 'runed';

	let { data } = $props();

	let isDeleting = $state(false);
	let isBulkDeleting = $state(false);
	let recordToDelete = $state(null);
	let selectedIds = $state([]);
	let bulkDeleteIds = $state([]);
	let showDeleteDialog = $state(false);
	let showBulkDeleteDialog = $state(false);
	let deleteError = $state('');
	let bulkDeleteError = $state('');
	let searchInput = $state('');
	let committedSearch = $state('');
	const loadedSearch = $derived(data.search ?? '');

	const fieldLabels = $derived(
		Object.fromEntries(data.config.fields.map((field) => [field.name, field.label]))
	);
	const fieldTypes = $derived(
		Object.fromEntries(data.config.fields.map((field) => [field.name, field.type]))
	);
	const recordIds = $derived(data.records.map((record) => record.id));
	const selectableRecordIds = $derived(new Set(recordIds));
	const visibleSelectedIds = $derived(selectedIds.filter((id) => selectableRecordIds.has(id)));
	const selectedCount = $derived(visibleSelectedIds.length);
	const allSelected = $derived(
		Boolean(recordIds.length) && visibleSelectedIds.length === recordIds.length
	);
	const someSelected = $derived(
		visibleSelectedIds.length > 0 && visibleSelectedIds.length < recordIds.length
	);
	const normalizedSearchInput = $derived(searchInput.trim());
	const hasActiveSearch = $derived(Boolean(data.search));

	watch(
		() => loadedSearch,
		(nextSearch) => {
			if (nextSearch !== committedSearch) {
				committedSearch = nextSearch;
				searchInput = nextSearch;
			}
		}
	);

	const debouncedSearch = new Debounced(() => normalizedSearchInput, 400);

	watch(
		() => debouncedSearch.current,
		(curr) => {
			if (curr === committedSearch) {
				return;
			}

			const nextUrl = new URL(page.url);

			if (curr) {
				nextUrl.searchParams.set('q', curr);
			} else {
				nextUrl.searchParams.delete('q');
			}

			nextUrl.searchParams.delete('page');
			committedSearch = curr;
			goto(resolve(`${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`), {
				replaceState: true,
				noScroll: true,
				keepFocus: true,
				invalidateAll: true
			});
		}
	);

	function buildPageHref(nextPage) {
		const targetPage = Math.max(1, nextPage);
		const nextUrl = new URL(page.url);

		if (targetPage <= 1) {
			nextUrl.searchParams.delete('page');
		} else {
			nextUrl.searchParams.set('page', String(targetPage));
		}

		return `${resolve(nextUrl.pathname)}${nextUrl.search}${nextUrl.hash}`;
	}

	function labelFor(column) {
		return (
			data.config.listColumnLabels?.[column] ??
			fieldLabels[column] ??
			column.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase())
		);
	}

	function formatValue(value, column) {
		if (value == null || value === '') {
			return '—';
		}

		if (fieldTypes[column] === 'edtf-interval') {
			return formatEdtfValueForDisplay(value);
		}

		if (fieldTypes[column] === 'select') {
			return getFieldOptionLabel(data.entity, column, value);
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

		const deleteResult = await deleteEntity(data.entity, recordToDelete.id);
		if (deleteResult.error) {
			deleteError = deleteResult.error;
		} else {
			selectedIds = selectedIds.filter((id) => id !== recordToDelete.id);
			await invalidateAll();
			showDeleteDialog = false;
			recordToDelete = null;
		}
		isDeleting = false;
	}

	async function handleBulkDelete() {
		if (!bulkDeleteIds.length) return;
		isBulkDeleting = true;
		bulkDeleteError = '';

		const bulkResult = await deleteEntities(data.entity, bulkDeleteIds);
		if (bulkResult.error) {
			bulkDeleteError = bulkResult.error;
			await invalidateAll();
		} else {
			selectedIds = [];
			await invalidateAll();
			showBulkDeleteDialog = false;
			bulkDeleteIds = [];
		}
		isBulkDeleting = false;
	}

	function promptDelete(record) {
		deleteError = '';
		recordToDelete = record;
		showDeleteDialog = true;
	}

	function promptBulkDelete() {
		if (!visibleSelectedIds.length) return;
		bulkDeleteError = '';
		bulkDeleteIds = [...visibleSelectedIds];
		showBulkDeleteDialog = true;
	}

	function handleOpen(record) {
		goto(resolve(`/projects/${data.projectId}/${data.entity}/${record.id}`));
	}

	function handleToggleRecord(recordId, checked) {
		selectedIds = checked
			? Array.from(new Set([...selectedIds, recordId]))
			: selectedIds.filter((id) => id !== recordId);
	}

	function handleToggleAll(checked) {
		selectedIds = checked ? [...recordIds] : [];
	}

	function handleCancelDelete() {
		deleteError = '';
		recordToDelete = null;
		showDeleteDialog = false;
	}

	function handleCancelBulkDelete() {
		bulkDeleteError = '';
		bulkDeleteIds = [];
		showBulkDeleteDialog = false;
	}

	function handleSearchInput(event) {
		searchInput = event.currentTarget.value;
	}

	function clearSearch() {
		searchInput = '';
	}
</script>

<svelte:head>
	<title>{data.config.label}</title>
</svelte:head>

<EntityPageHeader
	title={data.config.label}
	description={data.config.description}
	icon={data.config.key}
	headerBgClass={data.config.headerBgClass}
	headerTextClass={data.config.headerTextClass}
/>

<EntityListHeader
	title={data.config.label}
	singular={data.config.singular}
	count={data.pagination.totalRecords}
	searchValue={searchInput}
	onSearchInput={handleSearchInput}
	onClearSearch={clearSearch}
	onCreate={() => goto(resolve(`/projects/${data.projectId}/${data.entity}/create`))}
	importLabel="Import data"
	onImport={() =>
		goto(resolve(`/projects/${data.projectId}/actions/entities?entity=${data.entity}`))}
>
	{#snippet actions()}
		{#if data.entity === 'objects'}
			{#key data.projectId}
				<CombinedObjectReportDialog projectId={data.projectId} projectTitle={data.project.title} />
			{/key}
		{/if}
	{/snippet}
</EntityListHeader>

{#if data.listError}
	<div class="alert alert-danger mx-4">{data.listError}</div>
{:else if data.records.length === 0}
	<div class="mx-4">
		{#if hasActiveSearch}
			<EmptySet
				message="No matching {data.config.label.toLowerCase()}. Try a different search term or clear the search."
			/>
		{:else if data.entity === 'objects'}
			<EmptySet>
				<div class="d-flex flex-column align-items-center gap-3">
					<p class="text-body-secondary small mb-0 text-center">No objects yet</p>
					<BaseButton
						class="btn btn-outline-primary"
						text="Import objects"
						icon="upload"
						onClick={() =>
							goto(resolve(`/projects/${data.projectId}/actions/entities?entity=objects`))}
					/>
				</div>
			</EmptySet>
		{:else}
			<EmptySet
				message="No {data.config.label.toLowerCase()} yet. Create the first record for this project."
			/>
		{/if}
	</div>
{:else}
	{#if selectedCount > 0}
		<EntityListBulkActions
			{selectedCount}
			singularLabel={data.config.singular.toLowerCase()}
			pluralLabel={data.config.label.toLowerCase()}
			disabled={isBulkDeleting}
			onDelete={promptBulkDelete}
		/>
	{/if}

	<EntityListTable
		entity={data.entity}
		records={data.records}
		{labelFor}
		{formatValue}
		showMediaPreview={data.config.hasMedia}
		selectedIds={visibleSelectedIds}
		{allSelected}
		{someSelected}
		onToggleRecord={handleToggleRecord}
		onToggleAll={handleToggleAll}
		onOpen={handleOpen}
		onDelete={promptDelete}
	/>

	{#if (data.pagination?.totalPages ?? 1) > 1}
		<div class="d-flex justify-content-between align-items-center gap-3 flex-wrap px-4 py-3">
			<p class="mb-0">
				Showing {(data.pagination.currentPage - 1) * data.pagination.pageSize + 1}
				to {Math.min(
					data.pagination.currentPage * data.pagination.pageSize,
					data.pagination.totalRecords
				)}
				of {data.pagination.totalRecords}
				{data.config.label.toLowerCase()}
			</p>
			<BasePagination
				page={data.pagination.currentPage}
				pageSize={data.pagination.pageSize}
				count={data.pagination.totalRecords}
				hrefBuilder={buildPageHref}
			/>
		</div>
	{/if}
{/if}

<DeleteEntityDialog
	bind:open={showDeleteDialog}
	singular={data.config.singular}
	loading={isDeleting}
	error={deleteError}
	onConfirm={handleDelete}
	onCancel={handleCancelDelete}
/>

<DeleteEntitiesDialog
	bind:open={showBulkDeleteDialog}
	count={bulkDeleteIds.length}
	singular={data.config.singular}
	plural={data.config.label}
	loading={isBulkDeleting}
	error={bulkDeleteError}
	onConfirm={handleBulkDelete}
	onCancel={handleCancelBulkDelete}
/>
