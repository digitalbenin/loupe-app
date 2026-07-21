<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ProjectObjectsFilterBar from '$lib/components/project-home/ProjectObjectsFilterBar.svelte';
	import { queryProjectObjectsWithEventsPage } from '$lib/api/projects.js';
	import Timeline from '$lib/components/timeline/Timeline.svelte';
	import { watch } from 'runed';
	import { queryParameters, ssp } from 'sveltekit-search-params';

	let { data } = $props();

	const params = queryParameters(
		{
			objectId: ssp.array([]),
			ownerId: ssp.array([]),
			eventType: ssp.array([]),
			eventDateFrom: ssp.string(''),
			eventDateTo: ssp.string(''),
			actorId: ssp.array([]),
			actorRole: ssp.array([]),
			actorAndMode: ssp.boolean(false),
			searchField: ssp.array([]),
			searchTerm: ssp.array([])
		},
		{
			pushHistory: false,
			showDefaults: false
		}
	);

	const hasAnyObjects = $derived(data.totalObjectCountInProject > 0);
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
	let loadMoreError = $state('');
	let appliedRouteStateKey = $state('');

	function handleFiltersChange(filters = {}) {
		params.objectId = filters.objectIds ?? params.objectId;
		params.ownerId = filters.ownerIds ?? params.ownerId;
		params.eventType = filters.eventTypes ?? params.eventType;
		params.eventDateFrom = filters.eventDateFrom ?? params.eventDateFrom;
		params.eventDateTo = filters.eventDateTo ?? params.eventDateTo;
		params.actorId = filters.actorIds ?? params.actorId;
		params.actorRole = filters.actorRoles ?? params.actorRole;
		params.actorAndMode = filters.actorAndMode ?? params.actorAndMode;
		params.searchField = filters.searchFields ?? params.searchField;
		params.searchTerm = filters.searchTerms ?? params.searchTerm;
	}

	function getFilterSnapshot() {
		return {
			objectIds: params.objectId ?? [],
			ownerIds: params.ownerId ?? [],
			eventTypes: params.eventType ?? [],
			eventDateFrom: params.eventDateFrom ?? '',
			eventDateTo: params.eventDateTo ?? '',
			actorIds: params.actorId ?? [],
			actorRoles: params.actorRole ?? [],
			actorAndMode: params.actorAndMode ?? false,
			searchFields: params.searchField ?? [],
			searchTerms: params.searchTerm ?? []
		};
	}

	function buildCurrentQueryKey() {
		return JSON.stringify({ projectId: data.projectId, ...getFilterSnapshot() });
	}

	function buildPageOptions(nextPage) {
		return { ...getFilterSnapshot(), page: nextPage, pageSize };
	}

	async function loadNextObjectPage() {
		if (loadingMoreObjects || !hasMoreObjects || data.objectsWithEventsError) return;

		loadingMoreObjects = true;
		loadMoreError = '';
		const requestKey = buildCurrentQueryKey();
		const nextPage = currentPage + 1;

		try {
			const result = await queryProjectObjectsWithEventsPage(
				data.projectId,
				buildPageOptions(nextPage)
			);

			if (requestKey !== buildCurrentQueryKey()) return;
			if (result.error) throw new Error(result.error);

			const nextRows = result.data?.items ?? [];
			const existingIds = new Set(loadedObjectRows.map((r) => r.id));
			loadedObjectRows = [...loadedObjectRows, ...nextRows.filter((r) => !existingIds.has(r.id))];
			totalObjectCount = result.data?.totalCount ?? totalObjectCount;
			hasMoreObjects = Boolean(result.data?.hasMore);
			currentPage = result.data?.page ?? nextPage;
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

	watch(
		() => routeStateKey,
		(key) => {
			if (key === appliedRouteStateKey) return;

			appliedRouteStateKey = key;
			loadedObjectRows = [...initialObjectRows];
			totalObjectCount = data.objectsWithEventsTotalCount ?? initialObjectRows.length;
			currentPage = 1;
			hasMoreObjects = Boolean(data.objectsWithEventsHasMore);
			loadingMoreObjects = false;
			loadMoreError = '';
		}
	);
</script>

<svelte:head>
	<title>{data.project.title} - Timeline</title>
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
			projectId={data.projectId}
			objectOptions={data.objectOptions}
			ownerFacetItems={data.ownerFacetItems}
			eventTypeFacetCounts={data.eventTypeFacetCounts}
			actorFacetItems={data.actorFacetItems}
			selectedObjectIds={params.objectId ?? []}
			selectedOwnerIds={params.ownerId ?? []}
			selectedEventTypes={params.eventType ?? []}
			selectedEventDateFrom={params.eventDateFrom ?? ''}
			selectedEventDateTo={params.eventDateTo ?? ''}
			selectedActorIds={params.actorId ?? []}
			selectedActorRoleFilters={params.actorRole ?? []}
			selectedActorAndMode={params.actorAndMode ?? false}
			selectedSearchFields={params.searchField ?? []}
			selectedSearchTerms={params.searchTerm ?? []}
			onFiltersChange={handleFiltersChange}
		/>

		{#if data.objectsWithEventsError}
			<div class="alert alert-danger">{data.objectsWithEventsError}</div>
		{:else if loadedObjectRows.length === 0}
			<div class="alert alert-secondary mb-0">No objects match the selected filters.</div>
		{:else}
			<Timeline
				objects={loadedObjectRows}
				totalCount={totalObjectCount || data.objectsWithEventsTotalCount}
			/>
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
				<div class="d-flex align-items-center justify-content-center py-3">
					<BaseButton
						class="btn btn-outline-secondary btn-sm"
						text={loadingMoreObjects ? 'Loading...' : 'Load more'}
						icon={loadingMoreObjects ? 'arrow-repeat' : 'plus-lg'}
						onClick={loadNextObjectPage}
						disabled={loadingMoreObjects}
					/>
				</div>
			{/if}
		{/if}
	{/if}
</div>
