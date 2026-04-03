<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ProjectObjectEventsRow from '$lib/components/project-home/ProjectObjectEventsRow.svelte';
	import ProjectObjectsFilterBar from '$lib/components/project-home/ProjectObjectsFilterBar.svelte';

	let { data } = $props();

	function normalizeArrayValues(values) {
		if (!Array.isArray(values)) {
			return [];
		}

		return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
	}

	function handleFiltersChange(filters = {}) {
		const nextUrl = new URL(page.url);
		const collections = normalizeArrayValues(filters.collections);
		const eventTypes = normalizeArrayValues(filters.eventTypes);
		const eventDateFrom = String(filters.eventDateFrom ?? '').trim();
		const eventDateTo = String(filters.eventDateTo ?? '').trim();
		const actorIds = normalizeArrayValues(filters.actorIds);

		nextUrl.searchParams.delete('collection');
		for (const collection of collections) {
			nextUrl.searchParams.append('collection', collection);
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


{#if data.collectionsError}
	<div class="alert alert-danger">{data.collectionsError}</div>
{/if}

{#if data.facetsError}
	<div class="alert alert-danger">{data.facetsError}</div>
{/if}

<div class="d-flex flex-column gap-3">
	<ProjectObjectsFilterBar
		collections={data.collections}
		collectionFacetCounts={data.collectionFacetCounts}
		eventTypeFacetCounts={data.eventTypeFacetCounts}
		actorFacetItems={data.actorFacetItems}
		selectedCollections={data.selectedCollections}
		selectedEventTypes={data.selectedEventTypes}
		selectedEventDateFrom={data.selectedEventDateFrom}
		selectedEventDateTo={data.selectedEventDateTo}
		selectedActorIds={data.selectedActorIds}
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
</div>
