import { countProjectObjects, countProjectEvents, getProjectContextOptions, queryProjectFilterFacets, queryProjectObjectsWithEventsPage } from '$lib/api/projects.js';
import { readSspArrayParam } from '$lib/utils/url-params.js';
import { normalizeObjectEventActorRoleFilters } from '$lib/utils/object-event-actor-filters.js';

const PROJECT_HOME_PAGE_SIZE = 100;

export async function load({ params, url }) {
	const objectIds = readSspArrayParam(url.searchParams, 'objectId');
	const ownerIds = readSspArrayParam(url.searchParams, 'ownerId');
	const eventTypes = readSspArrayParam(url.searchParams, 'eventType');
	const eventDateFrom = String(url.searchParams.get('eventDateFrom') ?? '').trim();
	const eventDateTo = String(url.searchParams.get('eventDateTo') ?? '').trim();
	const actorIds = readSspArrayParam(url.searchParams, 'actorId');
	const actorRoles = normalizeObjectEventActorRoleFilters(readSspArrayParam(url.searchParams, 'actorRole'));
	const actorAndMode = String(url.searchParams.get('actorAndMode') ?? '').trim() === 'true';
	const searchFields = readSspArrayParam(url.searchParams, 'searchField');
	const searchTerms = readSspArrayParam(url.searchParams, 'searchTerm');

	const filterOptions = {
		objectIds, ownerIds, eventTypes, eventDateFrom, eventDateTo,
		actorIds, actorRoles, actorAndMode, searchFields, searchTerms,
		page: 1, pageSize: PROJECT_HOME_PAGE_SIZE
	};

	const [objectsWithEventsResult, facetsResult, contextOptionsResult, totalObjectCountResult, totalEventCountResult] = await Promise.all([
		queryProjectObjectsWithEventsPage(params.projectId, filterOptions),
		queryProjectFilterFacets(params.projectId, filterOptions),
		getProjectContextOptions(params.projectId, {
			entities: ['objects'],
			objectFilters: {
				objectIdFilters: objectIds, ownerIdFilters: ownerIds,
				eventTypeFilters: eventTypes, eventDateFrom, eventDateTo,
				actorIdFilters: actorIds, actorRoleFilters: actorRoles,
				actorAndMode
			}
		}),
		countProjectObjects(params.projectId),
		countProjectEvents(params.projectId)
	]);

	return {
		projectId: params.projectId,
		objectsWithEvents: objectsWithEventsResult.data?.items ?? [],
		objectsWithEventsTotalCount: objectsWithEventsResult.data?.totalCount ?? 0,
		objectsWithEventsTotalEventCount: objectsWithEventsResult.data?.totalEventCount ?? 0,
		objectsWithEventsHasMore: objectsWithEventsResult.data?.hasMore ?? false,
		objectsPageSize: objectsWithEventsResult.data?.pageSize ?? PROJECT_HOME_PAGE_SIZE,
		objectsWithEventsError: objectsWithEventsResult.error,
		objectOptions: contextOptionsResult.data?.objects ?? [],
		objectOptionsError: contextOptionsResult.error,
		totalObjectCountInProject: totalObjectCountResult.data ?? 0,
		totalEventCountInProject: totalEventCountResult.data ?? 0,
		ownerFacetItems: facetsResult.data?.ownerFacetItems ?? [],
		eventTypeFacetCounts: facetsResult.data?.eventTypeFacetCounts ?? {},
		actorFacetItems: facetsResult.data?.actorFacetItems ?? [],
		facetsError: facetsResult.error
	};
}
