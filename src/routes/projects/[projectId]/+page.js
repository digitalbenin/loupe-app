import {
	getProjectCollections,
	getProjectFilterFacets,
	getProjectObjectsWithEvents
} from '$lib/utils/projects.js';
import { normalizeObjectEventActorRoleFilters } from '$lib/utils/object-event-actor-filters.js';

function normalizeQueryValues(values) {
	return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
}

function normalizeOrderedQueryValues(values) {
	return values.map((value) => String(value ?? '').trim());
}

export async function load({ params, url }) {
	const selectedCollections = normalizeQueryValues(url.searchParams.getAll('collection'));
	const selectedEventTypes = normalizeQueryValues(url.searchParams.getAll('eventType'));
	const selectedEventDateFrom = String(url.searchParams.get('eventDateFrom') ?? '').trim();
	const selectedEventDateTo = String(url.searchParams.get('eventDateTo') ?? '').trim();
	const selectedActorIds = normalizeQueryValues(url.searchParams.getAll('actorId'));
	const selectedActorRoleFilters = normalizeObjectEventActorRoleFilters(url.searchParams.getAll('actorRole'));
	const selectedSearchFields = normalizeOrderedQueryValues(url.searchParams.getAll('searchField'));
	const selectedSearchTerms = normalizeOrderedQueryValues(url.searchParams.getAll('searchTerm'));
	const [collectionsResult, objectsWithEventsResult, facetsResult] = await Promise.all([
		getProjectCollections(params.projectId),
		getProjectObjectsWithEvents(params.projectId, {
			collections: selectedCollections,
			eventTypes: selectedEventTypes,
			eventDateFrom: selectedEventDateFrom,
			eventDateTo: selectedEventDateTo,
			actorIds: selectedActorIds,
			actorRoles: selectedActorRoleFilters,
			searchFields: selectedSearchFields,
			searchTerms: selectedSearchTerms
		}),
		getProjectFilterFacets(params.projectId, {
			collections: selectedCollections,
			eventTypes: selectedEventTypes,
			eventDateFrom: selectedEventDateFrom,
			eventDateTo: selectedEventDateTo,
			actorIds: selectedActorIds,
			actorRoles: selectedActorRoleFilters,
			searchFields: selectedSearchFields,
			searchTerms: selectedSearchTerms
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
		selectedActorIds,
		selectedActorRoleFilters,
		selectedSearchFields,
		selectedSearchTerms
	};
}
