import { countProjectObjects, getProjectContextOptions, queryProjectFilterFacets, queryProjectObjectsWithEventsPage } from '$lib/api/projects.js';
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
	const searchFields = readSspArrayParam(url.searchParams, 'searchField');
	const searchTerms = readSspArrayParam(url.searchParams, 'searchTerm');

	const filterOptions = {
		objectIds, ownerIds, eventTypes, eventDateFrom, eventDateTo,
		actorIds, actorRoles, searchFields, searchTerms,
		page: 1, pageSize: PROJECT_HOME_PAGE_SIZE
	};

	const [objectsWithEventsResult, facetsResult, contextOptionsResult, totalObjectCountResult] = await Promise.all([
		// (1) Paginated objects + linked events
		//     Enrichment then fetches all actors and only referenced
		//     references (avoiding JSONB media deserialization for unused rows).
		queryProjectObjectsWithEventsPage(params.projectId, filterOptions),

		// (2) Filter facets (owner, event type, actor) — 3 SQL queries (GROUP BY for
		//     event types + owners, then actor name map + raw rows for actor facets).
		//     Uses the same filters as (1) so facet counts stay in sync.
		queryProjectFilterFacets(params.projectId, filterOptions),

		// (3) Object dropdown options — 1 SQL query (SELECT id, title only, filtered).
		//     Only ['objects'] — events/actors/references options are not needed here
		getProjectContextOptions(params.projectId, {
			entities: ['objects'],
			objectFilters: {
				objectIdFilters: objectIds, ownerIdFilters: ownerIds,
				eventTypeFilters: eventTypes, eventDateFrom, eventDateTo,
				actorIdFilters: actorIds, actorRoleFilters: actorRoles
			}
		}),

		// (4) Lightweight COUNT(*) — 1 SQL query. Only used to gate the empty-state
		//     ("this project has no objects yet") welcome screen.
		countProjectObjects(params.projectId)
	]);

	return {
		projectId: params.projectId,
		objectsWithEvents: objectsWithEventsResult.data?.items ?? [],
		objectsWithEventsTotalCount: objectsWithEventsResult.data?.totalCount ?? 0,
		objectsWithEventsHasMore: objectsWithEventsResult.data?.hasMore ?? false,
		objectsPageSize: objectsWithEventsResult.data?.pageSize ?? PROJECT_HOME_PAGE_SIZE,
		objectsWithEventsError: objectsWithEventsResult.error,
		objectOptions: contextOptionsResult.data?.objects ?? [],
		objectOptionsError: contextOptionsResult.error,
		totalObjectCountInProject: totalObjectCountResult.data ?? 0,
		ownerFacetItems: facetsResult.data?.ownerFacetItems ?? [],
		eventTypeFacetCounts: facetsResult.data?.eventTypeFacetCounts ?? {},
		actorFacetItems: facetsResult.data?.actorFacetItems ?? [],
		facetsError: facetsResult.error
	};
}
