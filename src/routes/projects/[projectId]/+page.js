import {
	getProjectCollections,
	getProjectFilterFacets,
	getProjectObjectsWithEvents
} from '$lib/utils/projects.js';

function normalizeQueryValues(values) {
	return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
}

export async function load({ params, url }) {
	const selectedCollections = normalizeQueryValues(url.searchParams.getAll('collection'));
	const selectedEventTypes = normalizeQueryValues(url.searchParams.getAll('eventType'));
	const selectedEventDateFrom = String(url.searchParams.get('eventDateFrom') ?? '').trim();
	const selectedEventDateTo = String(url.searchParams.get('eventDateTo') ?? '').trim();
	const selectedActorIds = normalizeQueryValues(url.searchParams.getAll('actorId'));
	const [collectionsResult, objectsWithEventsResult, facetsResult] = await Promise.all([
		getProjectCollections(params.projectId),
		getProjectObjectsWithEvents(params.projectId, {
			collections: selectedCollections,
			eventTypes: selectedEventTypes,
			eventDateFrom: selectedEventDateFrom,
			eventDateTo: selectedEventDateTo,
			actorIds: selectedActorIds
		}),
		getProjectFilterFacets(params.projectId, {
			collections: selectedCollections,
			eventTypes: selectedEventTypes,
			eventDateFrom: selectedEventDateFrom,
			eventDateTo: selectedEventDateTo,
			actorIds: selectedActorIds
		})
	]);

	return {
		projectId: params.projectId,
		collections: collectionsResult.data ?? [],
		collectionsError: collectionsResult.error,
		objectsWithEvents: objectsWithEventsResult.data ?? [],
		objectsWithEventsError: objectsWithEventsResult.error,
		collectionFacetCounts: facetsResult.data?.collectionFacetCounts ?? {},
		eventTypeFacetCounts: facetsResult.data?.eventTypeFacetCounts ?? {},
		actorFacetItems: facetsResult.data?.actorFacetItems ?? [],
		facetsError: facetsResult.error,
		selectedCollections,
		selectedEventTypes,
		selectedEventDateFrom,
		selectedEventDateTo,
		selectedActorIds
	};
}
