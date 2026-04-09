<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ProjectObjectEventsRow from '$lib/components/project-home/ProjectObjectEventsRow.svelte';
	import ProjectObjectsFilterBar from '$lib/components/project-home/ProjectObjectsFilterBar.svelte';

	let { data } = $props();
	const hasAnyObjects = $derived(data.objectOptions.length > 0);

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

	function handleFiltersChange(filters = {}) {
		const nextUrl = new URL(page.url);
		const objectIds = normalizeArrayValues(filters.objectIds ?? data.selectedObjectIds);
		const ownerIds = normalizeArrayValues(filters.ownerIds ?? data.selectedOwnerIds);
		const eventTypes = normalizeArrayValues(filters.eventTypes ?? data.selectedEventTypes);
		const eventDateFrom = String(filters.eventDateFrom ?? data.selectedEventDateFrom ?? '').trim();
		const eventDateTo = String(filters.eventDateTo ?? data.selectedEventDateTo ?? '').trim();
		const actorIds = normalizeArrayValues(filters.actorIds ?? data.selectedActorIds);
		const actorRoleFilters = normalizeArrayValues(filters.actorRoles ?? data.selectedActorRoleFilters);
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

		goto(resolve(`${nextUrl.pathname}${nextUrl.search}`), {
			replaceState: true,
			noScroll: true,
			keepFocus: true,
			invalidateAll: true
		});
	}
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
						Start by adding one object manually or bring in a whole CSV to populate the workspace faster.
					</p>
				</div>

				<div class="row g-3">
					<div class="col-12 col-lg-6">
						<article class="card h-100 border-secondary-subtle">
							<div class="card-body d-flex flex-column gap-3 p-3">
								<div class="d-flex align-items-center gap-2">
									<div class="bg-primary-subtle text-primary rounded-3 d-inline-flex align-items-center justify-content-center" style="width: 2.5rem; height: 2.5rem;">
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
									<div class="bg-primary-subtle text-primary rounded-3 d-inline-flex align-items-center justify-content-center" style="width: 2.5rem; height: 2.5rem;">
										<i class="bi bi-filetype-csv"></i>
									</div>
									<h2 class="h6 mb-0">Import objects from CSV</h2>
								</div>
								<div class="d-flex flex-column gap-2">
									<p class="mb-0 small text-body-secondary">
										Load a spreadsheet and continue in the import flow to review records before saving them.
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

		{#if data.objectsWithEventsError}
		<div class="alert alert-danger">{data.objectsWithEventsError}</div>
		{:else if data.objectsWithEvents.length === 0}
		<div class="alert alert-secondary mb-0">No objects match the selected filters.</div>
		{:else}
			<div class="fw-semibold mt-3 mb-0">{data.objectsWithEvents.length} objects</div>
			<section class="bg-white border rounded p-3 d-flex flex-column gap-3">
				<div class="d-flex flex-column">
					{#each data.objectsWithEvents as objectRow, index (objectRow.id)}
						<ProjectObjectEventsRow
							projectId={data.projectId}
							{objectRow}
							isLast={index === data.objectsWithEvents.length - 1}
						/>
					{/each}
				</div>
			</section>
		{/if}
	{/if}
</div>
