<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { extent } from 'd3-array';
	import { scaleTime } from 'd3-scale';
	import edtf, { parse } from 'edtf';
	import { mapEDTF } from '$lib/utils/timeline.js';
	import ProjectObjectEventsRow from '$lib/components/project-home/ProjectObjectEventsRow.svelte';
	import ProjectObjectsFilterBar from '$lib/components/project-home/ProjectObjectsFilterBar.svelte';
	import { getProjectObjectsWithEventsPage } from '$lib/utils/projects.js';
	import TimelinexAxis from '$lib/components/project-home/TimelinexAxis.svelte';
	import ProjectObjectEventsRowHeader from '$lib/components/project-home/ProjectObjectEventsRowHeader.svelte';

	let { data } = $props();
	const hasAnyObjects = $derived(data.objectOptions.length > 0);
	const pageSize = $derived(data.objectsPageSize ?? 100);
	const initialObjectRows = $derived(
		Array.isArray(data.objectsWithEvents) ? data.objectsWithEvents : []
	);
	const routeStateKey = $derived(
		JSON.stringify({
			query: buildCurrentQueryKey(),
			initialObjectIds: initialObjectRows.map((row) => row.id),
			totalCount: data.objectsWithEventsTotalCount ?? initialObjectRows.length,
			hasMore: Boolean(data.objectsWithEventsHasMore),
			error: data.objectsWithEventsError ?? ''
		})
	);

	let loadedObjectRows = $state([]);
	let totalObjectCount = $state(0);
	let currentPage = $state(1);
	let hasMoreObjects = $state(false);
	let loadingMoreObjects = $state(false);
	let applyingFilters = $state(false);
	let loadMoreError = $state('');
	let loadMoreSentinel = $state(null);
	let appliedRouteStateKey = $state('');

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

	async function handleFiltersChange(filters = {}) {
		const nextUrl = new URL(page.url);
		const objectIds = normalizeArrayValues(filters.objectIds ?? data.selectedObjectIds);
		const ownerIds = normalizeArrayValues(filters.ownerIds ?? data.selectedOwnerIds);
		const eventTypes = normalizeArrayValues(filters.eventTypes ?? data.selectedEventTypes);
		const eventDateFrom = String(filters.eventDateFrom ?? data.selectedEventDateFrom ?? '').trim();
		const eventDateTo = String(filters.eventDateTo ?? data.selectedEventDateTo ?? '').trim();
		const actorIds = normalizeArrayValues(filters.actorIds ?? data.selectedActorIds);
		const actorRoleFilters = normalizeArrayValues(
			filters.actorRoles ?? data.selectedActorRoleFilters
		);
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
		for (const actorRoleFilter of actorRoleFilters) {
			nextUrl.searchParams.append('actorRole', actorRoleFilter);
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

		applyingFilters = true;

		try {
			await goto(nextPath, {
				replaceState: true,
				noScroll: true,
				keepFocus: true,
				invalidateAll: true
			});
		} catch (error) {
			applyingFilters = false;
			throw error;
		}
	}

	function buildCurrentQueryKey() {
		return JSON.stringify({
			projectId: data.projectId,
			objectIds: data.selectedObjectIds,
			ownerIds: data.selectedOwnerIds,
			eventTypes: data.selectedEventTypes,
			eventDateFrom: data.selectedEventDateFrom,
			eventDateTo: data.selectedEventDateTo,
			actorIds: data.selectedActorIds,
			actorRoles: data.selectedActorRoleFilters,
			searchFields: data.selectedSearchFields,
			searchTerms: data.selectedSearchTerms
		});
	}

	function buildPageOptions(nextPage) {
		return {
			objectIds: data.selectedObjectIds,
			ownerIds: data.selectedOwnerIds,
			eventTypes: data.selectedEventTypes,
			eventDateFrom: data.selectedEventDateFrom,
			eventDateTo: data.selectedEventDateTo,
			actorIds: data.selectedActorIds,
			actorRoles: data.selectedActorRoleFilters,
			searchFields: data.selectedSearchFields,
			searchTerms: data.selectedSearchTerms,
			page: nextPage,
			pageSize
		};
	}

	function shouldPrefetchNextPage() {
		if (
			typeof window === 'undefined' ||
			!loadMoreSentinel ||
			!hasMoreObjects ||
			loadingMoreObjects ||
			data.objectsWithEventsError
		) {
			return false;
		}

		const sentinelRect = loadMoreSentinel.getBoundingClientRect();

		return sentinelRect.top - window.innerHeight < 960;
	}

	async function loadNextObjectPage() {
		if (loadingMoreObjects || !hasMoreObjects || data.objectsWithEventsError) {
			return;
		}

		loadingMoreObjects = true;
		loadMoreError = '';
		const requestKey = buildCurrentQueryKey();
		const nextPage = currentPage + 1;

		try {
			const result = await getProjectObjectsWithEventsPage(
				data.projectId,
				buildPageOptions(nextPage)
			);

			if (requestKey !== buildCurrentQueryKey()) {
				return;
			}

			if (result.error) {
				throw new Error(result.error);
			}

			const nextRows = Array.isArray(result.data?.items) ? result.data.items : [];
			const existingIds = new Set(loadedObjectRows.map((row) => row.id));
			loadedObjectRows = [
				...loadedObjectRows,
				...nextRows.filter((row) => !existingIds.has(row.id))
			];
			totalObjectCount = result.data?.totalCount ?? totalObjectCount;
			hasMoreObjects = Boolean(result.data?.hasMore);
			currentPage = result.data?.page ?? nextPage;

			queueMicrotask(() => {
				if (requestKey === buildCurrentQueryKey() && shouldPrefetchNextPage()) {
					void loadNextObjectPage();
				}
			});
		} catch (error) {
			if (requestKey === buildCurrentQueryKey()) {
				loadMoreError = error instanceof Error ? error.message : String(error);
			}
		} finally {
			if (requestKey === buildCurrentQueryKey()) {
				loadingMoreObjects = false;
			}
		}
	}

	$effect(() => {
		const nextRouteStateKey = routeStateKey;

		if (nextRouteStateKey === appliedRouteStateKey) {
			return;
		}

		appliedRouteStateKey = nextRouteStateKey;
		loadedObjectRows = [...initialObjectRows];
		totalObjectCount = data.objectsWithEventsTotalCount ?? initialObjectRows.length;
		currentPage = 1;
		hasMoreObjects = Boolean(data.objectsWithEventsHasMore);
		applyingFilters = false;
		loadingMoreObjects = false;
		loadMoreError = '';

		queueMicrotask(() => {
			if (shouldPrefetchNextPage()) {
				void loadNextObjectPage();
			}
		});
	});

	$effect(() => {
		if (!loadMoreSentinel || !hasMoreObjects || data.objectsWithEventsError) {
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					void loadNextObjectPage();
				}
			},
			{ rootMargin: '960px 0px' }
		);

		observer.observe(loadMoreSentinel);

		return () => {
			observer.disconnect();
		};
	});

	$effect(() => {
		loadedObjectRows.length;
		hasMoreObjects;
		loadingMoreObjects;
		loadMoreSentinel;
		data.objectsWithEventsError;

		if (shouldPrefetchNextPage()) {
			void loadNextObjectPage();
		}
	});

	// start creating timescale
	const min = $derived(
		loadedObjectRows
			.map((row) =>
				row.linkedEvents
					.map((event) => mapEDTF(edtf(event.eventDateEdtf)).beginOfTheBegin)
					.filter(Boolean)
			)
			.flat()
	);
	const max = $derived(
		loadedObjectRows
			.map((row) =>
				row.linkedEvents
					.map((event) => mapEDTF(edtf(event.eventDateEdtf)).endOfTheEnd)
					.filter(Boolean)
			)
			.flat()
	);
	let pixelsPerYear = $state(4);
	const extentMinMax = $derived(extent([...min, ...max]));
	const maxRange = $derived(
		(extentMinMax[1]?.getFullYear() - extentMinMax[0]?.getFullYear()) * pixelsPerYear
	);
	const xScale = $derived(scaleTime().domain(extentMinMax).range([0, maxRange]));

	let heigth = $state(0);
	let simple = $state(false);
	let root = $state();
</script>

<svelte:head>
	<title>{data.project.title} - Object Event Map</title>
</svelte:head>

{#if data.facetsError}
	<div class="alert alert-danger">{data.facetsError}</div>
{/if}

{#if data.objectOptionsError}
	<div class="alert alert-danger">{data.objectOptionsError}</div>
{/if}

<div class="d-flex flex-column gap-3">
	{#if !hasAnyObjects && !data.objectOptionsError && !data.objectsWithEventsError && !data.facetsError}
		<section class="card bg-transparent border-0">
			<div class="card-body p-4 d-flex flex-column gap-3">
				<div class="d-flex flex-column gap-1 mb-4">
					<p class="text-uppercase fw-semibold small text-primary mb-0">Welcome</p>
					<h1 class="h4 mb-0">This project has no objects yet.</h1>
					<p class="mb-0 mt-2 small text-body-secondary">
						Start by adding one object manually or bring in a whole CSV to populate the workspace
						faster.
					</p>
				</div>

				<div class="row g-3">
					<div class="col-12 col-lg-6">
						<article class="card h-100 border-secondary-subtle">
							<div class="card-body d-flex flex-column gap-3 p-3">
								<div class="d-flex align-items-center gap-2">
									<div
										class="bg-primary-subtle text-primary rounded-3 d-inline-flex align-items-center justify-content-center"
										style="width: 2.5rem; height: 2.5rem;"
									>
										<i class="bi bi-box-seam"></i>
									</div>
									<h2 class="h6 mb-0">Create the first object</h2>
								</div>
								<div class="d-flex flex-column gap-2">
									<p class="mb-0 small text-body-secondary">
										Open the object form and add the first record by hand.
									</p>
								</div>
								<div class="mt-auto">
									<BaseButton
										class="btn btn-sm btn-primary"
										icon="plus-circle"
										text="Create object"
										onClick={() => goto(resolve(`/projects/${data.projectId}/objects/create`))}
									/>
								</div>
							</div>
						</article>
					</div>

					<div class="col-12 col-lg-6">
						<article class="card h-100 border-secondary-subtle">
							<div class="card-body d-flex flex-column gap-3 p-3">
								<div class="d-flex align-items-center gap-2">
									<div
										class="bg-primary-subtle text-primary rounded-3 d-inline-flex align-items-center justify-content-center"
										style="width: 2.5rem; height: 2.5rem;"
									>
										<i class="bi bi-filetype-csv"></i>
									</div>
									<h2 class="h6 mb-0">Import objects from CSV</h2>
								</div>
								<div class="d-flex flex-column gap-2">
									<p class="mb-0 small text-body-secondary">
										Load a spreadsheet and continue in the import flow to review records before
										saving them.
									</p>
								</div>
								<div class="mt-auto">
									<BaseButton
										class="btn btn-sm btn-primary"
										icon="upload"
										text="Import CSV"
										onClick={() => goto(resolve(`/projects/${data.projectId}/actions/entities`))}
									/>
								</div>
							</div>
						</article>
					</div>
				</div>
			</div>
		</section>
	{:else}
		<ProjectObjectsFilterBar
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

		{#if applyingFilters}
			<section class="bg-white border rounded p-4 d-flex align-items-center justify-content-center">
				<div class="d-inline-flex align-items-center gap-3 text-body-secondary">
					<span class="spinner-border" aria-hidden="true"></span>
					<div class="d-flex flex-column gap-1">
						<span class="fw-semibold text-body-emphasis">Updating object list</span>
						<span class="small">Fetching filtered results...</span>
					</div>
				</div>
			</section>
		{:else if data.objectsWithEventsError}
			<div class="alert alert-danger">{data.objectsWithEventsError}</div>
		{:else if loadedObjectRows.length === 0}
			<div class="alert alert-secondary mb-0">No objects match the selected filters.</div>
		{:else}
			<div class="fw-semibold mt-3 mb-0 d-flex align-items-center justify-content-between">
				<div>{totalObjectCount} objects</div>
				<div class="d-flex align-items-center gap-4">
					<div class="d-flex align-items-center gap-2">
						<input
							type="number"
							class="form-control form-sm"
							min="1"
							max="100"
							step="1"
							bind:value={pixelsPerYear}
						/>
						<span class="small text-body-secondary"> pixels/year</span>
					</div>
					<div class="d-flex align-items-center gap-2">
						<input type="checkbox" class="form-check-input" bind:checked={simple} />
						<span class="small text-body-secondary"> Simple view</span>
					</div>
				</div>
			</div>
			<section class="bg-white border rounded p-3 d-flex flex-column overflow-hidden gap-3">
				<div
					class="d-flex flex-column overflow-x-auto position-relative"
					bind:clientHeight={heigth}
					bind:this={root}
				>
					<TimelinexAxis {xScale} width={maxRange} ticksHeigth={heigth} />
					{#each loadedObjectRows as objectRow, index (objectRow.id)}
						<ProjectObjectEventsRowHeader projectId={data.projectId} {objectRow}
						></ProjectObjectEventsRowHeader>
						<ProjectObjectEventsRow
							projectId={data.projectId}
							{objectRow}
							{xScale}
							{simple}
							{root}
							isLast={index === loadedObjectRows.length - 1}
						/>
					{/each}
				</div>

				{#if loadMoreError}
					<div
						class="alert alert-danger d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-0"
					>
						<span>{loadMoreError}</span>
						<BaseButton
							class="btn btn-sm btn-outline-danger"
							text="Retry"
							onClick={loadNextObjectPage}
							disabled={loadingMoreObjects}
						/>
					</div>
				{/if}

				{#if hasMoreObjects}
					<div
						bind:this={loadMoreSentinel}
						class="d-flex align-items-center justify-content-center py-3"
					>
						{#if loadingMoreObjects}
							<div class="d-inline-flex align-items-center gap-2 small text-body-secondary">
								<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
								<span>Loading more objects...</span>
							</div>
						{:else}
							<div class="small text-body-secondary">Scroll to load more</div>
						{/if}
					</div>
				{/if}
			</section>
		{/if}
	{/if}
</div>
