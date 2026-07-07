<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';
	import ProjectObjectsFilterBar from '$lib/components/project-home/ProjectObjectsFilterBar.svelte';
	import { downloadProjectExport, PROJECT_EXPORT_FORMATS } from '$lib/services/project-export.js';

	import ProjectExportOptionSelector from './ProjectExportOptionSelector.svelte';
	import ProjectExportStatus from './ProjectExportStatus.svelte';

	let { data } = $props();

	let selectedFormat = $state(PROJECT_EXPORT_FORMATS[0]?.key ?? 'flat-csv');
	let exporting = $state(false);
	let exportError = $state('');
	let exportSuccess = $state('');
	let downloadedFileName = $state('');

	function normalizeArrayValues(values) {
		if (!Array.isArray(values)) {
			return [];
		}

		return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
	}

	function normalizeOrderedValues(values) {
		if (!Array.isArray(values)) {
			return [];
		}

		return values.map((value) => String(value ?? '').trim());
	}

	const activeExportFilters = $derived.by(() => ({
		objectIds: normalizeArrayValues(data.selectedObjectIds),
		ownerIds: normalizeArrayValues(data.selectedOwnerIds),
		eventTypes: normalizeArrayValues(data.selectedEventTypes),
		eventDateFrom: String(data.selectedEventDateFrom ?? '').trim(),
		eventDateTo: String(data.selectedEventDateTo ?? '').trim(),
		actorIds: normalizeArrayValues(data.selectedActorIds),
		actorRoles: normalizeArrayValues(data.selectedActorRoleFilters),
		searchFields: normalizeOrderedValues(data.selectedSearchFields),
		searchTerms: normalizeOrderedValues(data.selectedSearchTerms)
	}));

	const hasActiveFilters = $derived.by(() => {
		const filters = activeExportFilters;

		return (
			filters.objectIds.length > 0 ||
			filters.ownerIds.length > 0 ||
			filters.eventTypes.length > 0 ||
			Boolean(filters.eventDateFrom) ||
			Boolean(filters.eventDateTo) ||
			filters.actorIds.length > 0 ||
			filters.actorRoles.length > 0 ||
			filters.searchTerms.some((term) => Boolean(String(term ?? '').trim()))
		);
	});

	const exportScopeSummary = $derived.by(() => {
		const objectCount = Number(data.filteredObjectCount ?? 0);
		const eventCount = Number(data.filteredEventCount ?? 0);
		const objectLabel = objectCount === 1 ? 'object' : 'objects';
		const eventLabel = eventCount === 1 ? 'event' : 'events';

		return `${objectCount} ${objectLabel}, ${eventCount} ${eventLabel}`;
	});

	const filteredProjectHomePath = $derived(`/projects/${data.projectId}${page.url.search}`);

	const selectedOption = $derived.by(
		() =>
			PROJECT_EXPORT_FORMATS.find((option) => option.key === selectedFormat) ??
			PROJECT_EXPORT_FORMATS[0]
	);
	const exportButtonLabel = $derived.by(() => {
		if (exporting) {
			return selectedOption ? `Exporting ${selectedOption.label.toLowerCase()}...` : 'Exporting...';
		}

		return selectedOption ? `Export ${selectedOption.label}` : 'Export';
	});

	async function handleFiltersChange(filters = {}) {
		const nextUrl = new URL(page.url);
		const objectIds = normalizeArrayValues(filters.objectIds ?? data.selectedObjectIds);
		const ownerIds = normalizeArrayValues(filters.ownerIds ?? data.selectedOwnerIds);
		const eventTypes = normalizeArrayValues(filters.eventTypes ?? data.selectedEventTypes);
		const eventDateFrom = String(filters.eventDateFrom ?? data.selectedEventDateFrom ?? '').trim();
		const eventDateTo = String(filters.eventDateTo ?? data.selectedEventDateTo ?? '').trim();
		const actorIds = normalizeArrayValues(filters.actorIds ?? data.selectedActorIds);
		const actorRoles = normalizeArrayValues(filters.actorRoles ?? data.selectedActorRoleFilters);
		const searchFields = normalizeOrderedValues(filters.searchFields ?? data.selectedSearchFields);
		const searchTerms = normalizeOrderedValues(filters.searchTerms ?? data.selectedSearchTerms);

		nextUrl.searchParams.delete('objectId');
		for (const objectId of objectIds) {
			nextUrl.searchParams.append('objectId', objectId);
		}

		nextUrl.searchParams.delete('ownerId');
		for (const ownerId of ownerIds) {
			nextUrl.searchParams.append('ownerId', ownerId);
		}

		nextUrl.searchParams.delete('eventType');
		for (const eventType of eventTypes) {
			nextUrl.searchParams.append('eventType', eventType);
		}

		if (eventDateFrom) {
			nextUrl.searchParams.set('eventDateFrom', eventDateFrom);
		} else {
			nextUrl.searchParams.delete('eventDateFrom');
		}

		if (eventDateTo) {
			nextUrl.searchParams.set('eventDateTo', eventDateTo);
		} else {
			nextUrl.searchParams.delete('eventDateTo');
		}

		nextUrl.searchParams.delete('actorId');
		for (const actorId of actorIds) {
			nextUrl.searchParams.append('actorId', actorId);
		}

		nextUrl.searchParams.delete('actorRole');
		for (const actorRole of actorRoles) {
			nextUrl.searchParams.append('actorRole', actorRole);
		}

		nextUrl.searchParams.delete('searchField');
		nextUrl.searchParams.delete('searchTerm');
		const searchRowCount = Math.max(searchFields.length, searchTerms.length);
		for (let index = 0; index < searchRowCount; index += 1) {
			const field = String(searchFields[index] ?? '').trim();
			const term = String(searchTerms[index] ?? '').trim();

			if (!term) {
				continue;
			}

			nextUrl.searchParams.append('searchField', field || 'all');
			nextUrl.searchParams.append('searchTerm', term);
		}

		const nextPath = resolve(`${nextUrl.pathname}${nextUrl.search}`);
		const currentPath = resolve(`${page.url.pathname}${page.url.search}`);

		if (nextPath === currentPath) {
			return;
		}

		exportError = '';
		exportSuccess = '';
		downloadedFileName = '';

		await goto(nextPath, {
			replaceState: true,
			noScroll: true,
			keepFocus: true,
			invalidateAll: true
		});
	}

	function handleSelectFormat(formatKey) {
		selectedFormat = formatKey;
		exportError = '';
		exportSuccess = '';
		downloadedFileName = '';
	}

	async function handleExport() {
		if (exporting || !selectedFormat) {
			return;
		}

		exporting = true;
		exportError = '';
		exportSuccess = '';
		downloadedFileName = '';

		try {
			const result = await downloadProjectExport(
				data.projectId,
				selectedFormat,
				activeExportFilters
			);
			exportSuccess = result.message;
			downloadedFileName = result.fileName;
		} catch (error) {
			exportError = error instanceof Error ? error.message : String(error);
		} finally {
			exporting = false;
		}
	}
</script>

<svelte:head>
	<title>Export</title>
</svelte:head>

<EntityPageHeader title="Export" icon="download"></EntityPageHeader>

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-4">
		<div class="d-flex flex-column gap-2">
			<h2 class="h4 mb-0">Export project data</h2>
			<p class="mb-2">
				Choose one export format, optionally narrow the dataset with the same filters used in
				Project Home, then download the generated file directly from the browser.
			</p>
		</div>

		<ProjectObjectsFilterBar
			projectId={data.projectId}
			objectOptions={data.objectOptions}
			ownerFacetItems={data.ownerFacetItems}
			eventTypeFacetCounts={data.eventTypeFacetCounts}
			actorFacetItems={data.actorFacetItems}
			selectedObjectIds={data.selectedObjectIds}
			selectedOwnerIds={data.selectedOwnerIds}
			selectedEventTypes={data.selectedEventTypes}
			selectedEventDateFrom={data.selectedEventDateFrom}
			selectedEventDateTo={data.selectedEventDateTo}
			selectedActorIds={data.selectedActorIds}
			selectedActorRoleFilters={data.selectedActorRoleFilters}
			selectedSearchFields={data.selectedSearchFields}
			selectedSearchTerms={data.selectedSearchTerms}
			onFiltersChange={handleFiltersChange}
		/>

		{#if hasActiveFilters}
			<p class="mb-0">
				Current filtered export scope: {exportScopeSummary}.
				<a href={resolve(filteredProjectHomePath)} target="_blank" rel="noreferrer">see them</a>
			</p>
		{/if}

		<div class="d-flex flex-column gap-3">
			<div class="d-flex flex-column gap-2">
				<p class="mb-0 fw-semibold">Format</p>
				<ProjectExportOptionSelector
					options={PROJECT_EXPORT_FORMATS}
					bind:selectedKey={selectedFormat}
					disabled={exporting}
					onSelect={handleSelectFormat}
				/>
			</div>

			{#if selectedOption}
				<div class="d-flex flex-column gap-2">
					<p class="mb-2">{selectedOption.description}</p>
				</div>
			{/if}
		</div>

		<div class="d-flex flex-wrap gap-2">
			<BaseButton
				class="btn btn-primary"
				icon="download"
				text={exportButtonLabel}
				onClick={handleExport}
				disabled={exporting}
				loading={exporting}
			/>
		</div>

		<ProjectExportStatus
			error={exportError}
			success={exportSuccess}
			fileName={downloadedFileName}
		/>
	</div>
</section>
