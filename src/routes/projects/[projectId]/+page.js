import {
	getProjectContextOptions,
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
	const selectedObjectIds = normalizeQueryValues(url.searchParams.getAll('objectId'));
	const selectedOwnerIds = normalizeQueryValues(url.searchParams.getAll('ownerId'));
	const selectedEventTypes = normalizeQueryValues(url.searchParams.getAll('eventType'));
	const selectedEventDateFrom = String(url.searchParams.get('eventDateFrom') ?? '').trim();
	const selectedEventDateTo = String(url.searchParams.get('eventDateTo') ?? '').trim();
	const selectedActorIds = normalizeQueryValues(url.searchParams.getAll('actorId'));
	const selectedActorRoleFilters = normalizeObjectEventActorRoleFilters(url.searchParams.getAll('actorRole'));
	const selectedSearchFields = normalizeOrderedQueryValues(url.searchParams.getAll('searchField'));
	const selectedSearchTerms = normalizeOrderedQueryValues(url.searchParams.getAll('searchTerm'));
	const [objectsWithEventsResult, facetsResult, contextOptionsResult] = await Promise.all([
		getProjectObjectsWithEvents(params.projectId, {
			objectIds: selectedObjectIds,
			ownerIds: selectedOwnerIds,
			eventTypes: selectedEventTypes,
			eventDateFrom: selectedEventDateFrom,
			eventDateTo: selectedEventDateTo,
			actorIds: selectedActorIds,
			actorRoles: selectedActorRoleFilters,
			searchFields: selectedSearchFields,
			searchTerms: selectedSearchTerms
		}),
		getProjectFilterFacets(params.projectId, {
			objectIds: selectedObjectIds,
			ownerIds: selectedOwnerIds,
			eventTypes: selectedEventTypes,
			eventDateFrom: selectedEventDateFrom,
			eventDateTo: selectedEventDateTo,
			actorIds: selectedActorIds,
			actorRoles: selectedActorRoleFilters,
			searchFields: selectedSearchFields,
			searchTerms: selectedSearchTerms
		}),
		getProjectContextOptions(params.projectId)
	]);

	return {
		projectId: params.projectId,
		objectsWithEvents: objectsWithEventsResult.data ?? [],
		objectsWithEventsError: objectsWithEventsResult.error,
		objectOptions: contextOptionsResult.data?.objects ?? [],
		objectOptionsError: contextOptionsResult.error,
		ownerFacetItems: facetsResult.data?.ownerFacetItems ?? [],
		eventTypeFacetCounts: facetsResult.data?.eventTypeFacetCounts ?? {},
		actorFacetItems: facetsResult.data?.actorFacetItems ?? [],
		facetsError: facetsResult.error,
		selectedObjectIds,
		selectedOwnerIds,
		selectedEventTypes,
		selectedEventDateFrom,
		selectedEventDateTo,
		selectedActorIds,
		selectedActorRoleFilters,
		selectedSearchFields,
		selectedSearchTerms
	};
}
