import {
	queryProjectObjectsWithEvents,
	getProjectContextOptions,
	queryProjectFilterFacets
} from '$lib/api/projects.js';
import { readSspArrayParam } from '$lib/utils/url-params.js';
import { normalizeObjectEventActorRoleFilters } from '$lib/utils/object-event-actor-filters.js';

export async function load({ params, url }) {
	const objectIds = readSspArrayParam(url.searchParams, 'objectId');
	const ownerIds = readSspArrayParam(url.searchParams, 'ownerId');
	const eventTypes = readSspArrayParam(url.searchParams, 'eventType');
	const eventDateFrom = String(url.searchParams.get('eventDateFrom') ?? '').trim();
	const eventDateTo = String(url.searchParams.get('eventDateTo') ?? '').trim();
	const actorIds = readSspArrayParam(url.searchParams, 'actorId');
	const actorRoles = normalizeObjectEventActorRoleFilters(readSspArrayParam(url.searchParams, 'actorRole'));
	const searchFields = readSspArrayParam(url.searchParams, 'searchField');
	const searchTerms = readSspArrayParam(url.searchParams, 'searchTerm');

	const filterOptions = {
		objectIds, ownerIds, eventTypes, eventDateFrom, eventDateTo,
		actorIds, actorRoles, searchFields, searchTerms
	};

	const [filteredObjectsResult, facetsResult, contextOptionsResult] = await Promise.all([
		queryProjectObjectsWithEvents(params.projectId, filterOptions),
		queryProjectFilterFacets(params.projectId, filterOptions),
		getProjectContextOptions(params.projectId, { entities: ['objects'] })
	]);

	const filteredObjects = filteredObjectsResult.data ?? [];
	const filteredEventCount = new Set(
		filteredObjects
			.flatMap((objectRow) => objectRow.linkedEvents ?? [])
			.map((eventRow) => String(eventRow.eventId ?? '').trim())
			.filter(Boolean)
	).size;

	return {
		projectId: params.projectId,
		filteredObjectCount: filteredObjects.length,
		filteredEventCount,
		filteredResultsError: filteredObjectsResult.error,
		objectOptions: contextOptionsResult.data?.objects ?? [],
		objectOptionsError: contextOptionsResult.error,
		ownerFacetItems: facetsResult.data?.ownerFacetItems ?? [],
		eventTypeFacetCounts: facetsResult.data?.eventTypeFacetCounts ?? {},
		actorFacetItems: facetsResult.data?.actorFacetItems ?? [],
		facetsError: facetsResult.error,
		selectedObjectIds: objectIds,
		selectedOwnerIds: ownerIds,
		selectedEventTypes: eventTypes,
		selectedEventDateFrom: eventDateFrom,
		selectedEventDateTo: eventDateTo,
		selectedActorIds: actorIds,
		selectedActorRoleFilters: actorRoles,
		selectedSearchFields: searchFields,
		selectedSearchTerms: searchTerms
	};
}