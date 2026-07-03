import { and, asc, count, countDistinct, desc, eq, inArray, sql } from 'drizzle-orm';

import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';
import { EVENT_TYPE_VALUES } from '$lib/config/event-types.js';
import { PROJECT_HOME_SEARCH_FIELD_DEFINITIONS } from '$lib/config/project-home-search-fields.js';
import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
import { toEventDateFilterColumns } from '$lib/utils/edtf.js';
import {
	normalizeObjectEventActorRoleFilters,
	parseObjectEventActorRoleFilter
} from '$lib/utils/object-event-actor-filters.js';

import { getDb } from './client.js';
import { actors, events, objectEvents, objects, projects, references } from './schema.js';

const tables = {
	projects,
	objects,
	actors,
	events,
	references,
	'object-events': objectEvents
};

const FULL_TEXT_SEARCH_CONFIG = 'simple';
const SEARCHABLE_FIELD_TYPES = new Set(['text', 'textarea', 'select', 'edtf-interval', 'json', 'url-list']);

function getTable(entity) {
	const table = tables[entity];

	if (!table) {
		throw new Error(`Unknown entity: ${entity}`);
	}

	return table;
}

function getScopeFilter(entity, projectId) {
	if (!ENTITY_CONFIG[entity]?.projectScoped) {
		return undefined;
	}

	if (!projectId) {
		throw new Error(`A project is required for ${entity}`);
	}

	return eq(getTable(entity).projectId, projectId);
}

function normalizePaginationOptions(options = {}) {
	const pageSize = Number.parseInt(String(options.pageSize ?? ''), 10);
	const page = Number.parseInt(String(options.page ?? ''), 10);

	if (!Number.isFinite(pageSize) || pageSize <= 0) {
		return null;
	}

	const normalizedPage = Number.isFinite(page) && page > 0 ? page : 1;

	return {
		page: normalizedPage,
		pageSize,
		offset: (normalizedPage - 1) * pageSize
	};
}

function normalizeSearchValue(value) {
	return String(value ?? '').trim();
}

function buildPrefixTsQuery(value) {
	const normalizedValue = normalizeSearchValue(value);
	const tokens = normalizedValue.match(/[\p{L}\p{N}]+/gu) ?? [];

	if (!tokens.length) {
		return '';
	}

	return tokens.map((token) => `${token}:*`).join(' & ');
}

function getSearchableColumns(entity, table) {
	const config = ENTITY_CONFIG[entity];

	if (!config) {
		return [];
	}

	return config.fields
		.filter((field) => SEARCHABLE_FIELD_TYPES.has(field.type))
		.map((field) => table[field.name])
		.filter(Boolean);
}

function buildSearchDocument(entity, table) {
	const searchableColumns = getSearchableColumns(entity, table);

	if (!searchableColumns.length) {
		return null;
	}

	return searchableColumns.reduce(
		(document, column) => sql`${document} || ' ' || coalesce(cast(${column} as text), '')`,
		sql`''`
	);
}

function getTextSearchParts(entity, table, options = {}) {
	const tsQuery = buildPrefixTsQuery(options.search);

	if (!tsQuery) {
		return null;
	}

	const document = buildSearchDocument(entity, table);

	if (!document) {
		return null;
	}

	const vector = sql`to_tsvector(${FULL_TEXT_SEARCH_CONFIG}, ${document})`;
	const query = sql`to_tsquery(${FULL_TEXT_SEARCH_CONFIG}, ${tsQuery})`;

	return {
		search: normalizeSearchValue(options.search),
		condition: sql`${vector} @@ ${query}`,
		rank: sql`ts_rank_cd(${vector}, ${query})`
	};
}

function normalizeIdList(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	return value.filter(Boolean);
}

function buildRelationCountMaps(relationRows) {
	const objectEventCounts = new Map();
	const eventObjectSets = new Map();
	const actorEventSets = new Map();

	for (const row of relationRows) {
		if (row.objectId) {
			objectEventCounts.set(row.objectId, (objectEventCounts.get(row.objectId) ?? 0) + 1);
		}

		if (row.eventId && row.objectId) {
			if (!eventObjectSets.has(row.eventId)) {
				eventObjectSets.set(row.eventId, new Set());
			}

			eventObjectSets.get(row.eventId).add(row.objectId);
		}

		const actorIds = new Set([
			...normalizeIdList(row.sourceActorIds),
			...normalizeIdList(row.targetActorIds),
			...normalizeIdList(row.intermediateActorIds)
		]);

		for (const actorId of actorIds) {
			if (!actorEventSets.has(actorId)) {
				actorEventSets.set(actorId, new Set());
			}

			if (row.eventId) {
				actorEventSets.get(actorId).add(row.eventId);
			}
		}
	}

	return {
		objectEventCounts,
		eventObjectCounts: new Map(
			Array.from(eventObjectSets.entries(), ([eventId, objectIds]) => [eventId, objectIds.size])
		),
		actorEventCounts: new Map(
			Array.from(actorEventSets.entries(), ([actorId, eventIds]) => [actorId, eventIds.size])
		)
	};
}

async function addRelationCountsToRecords(entity, projectId, rows) {
	if (!projectId || !rows.length || !['objects', 'events', 'actors'].includes(entity)) {
		return rows;
	}

	const db = await getDb();
	const relationRows = await db
		.select({
			objectId: objectEvents.objectId,
			eventId: objectEvents.eventId,
			sourceActorIds: objectEvents.sourceActorIds,
			targetActorIds: objectEvents.targetActorIds,
			intermediateActorIds: objectEvents.intermediateActorIds
		})
		.from(objectEvents)
		.where(eq(objectEvents.projectId, projectId));

	const { objectEventCounts, eventObjectCounts, actorEventCounts } = buildRelationCountMaps(relationRows);

	if (entity === 'objects') {
		return rows.map((row) => ({
			...row,
			linkedEventsCount: objectEventCounts.get(row.id) ?? 0
		}));
	}

	if (entity === 'events') {
		return rows.map((row) => ({
			...row,
			linkedObjectsCount: eventObjectCounts.get(row.id) ?? 0
		}));
	}

	return rows.map((row) => ({
		...row,
		linkedEventsCount: actorEventCounts.get(row.id) ?? 0
	}));
}

function buildLabelMap(rows, labelField, fallbackLabel = (row) => row.id) {
	return new Map(
		rows.map((row) => {
			const label = String(row[labelField] ?? '').trim() || fallbackLabel(row);

			return [row.id, label];
		})
	);
}

function normalizeSearchRows(searchFields, searchTerms) {
	const fields = Array.isArray(searchFields) ? searchFields : [searchFields];
	const terms = Array.isArray(searchTerms) ? searchTerms : [searchTerms];
	const rowCount = Math.max(fields.length, terms.length);
	const rows = [];

	for (let index = 0; index < rowCount; index += 1) {
		const field = String(fields[index] ?? '').trim() || 'all';
		const term = String(terms[index] ?? '').trim();

		if (!term) {
			continue;
		}

		rows.push({ field, term: term.toLowerCase() });
	}

	return rows;
}

function stringifySearchValue(value) {
	if (value == null) {
		return '';
	}

	if (Array.isArray(value)) {
		return value.map((entry) => stringifySearchValue(entry)).filter(Boolean).join(' ');
	}

	if (typeof value === 'object') {
		try {
			return JSON.stringify(value);
		} catch {
			return String(value);
		}
	}

	return String(value);
}

function getObjectSearchText(objectRow, field) {
	switch (field) {
		case 'title':
		case 'inventoryNumber':
		case 'link':
			return stringifySearchValue(objectRow?.[field]);
		case 'metadata':
			return stringifySearchValue(objectRow?.metadata);
		case 'all':
			return [objectRow?.title, objectRow?.inventoryNumber, objectRow?.link, objectRow?.metadata]
				.map((value) => stringifySearchValue(value))
				.filter(Boolean)
				.join(' ');
		default:
			return '';
	}
}

function getRelationSearchText(relation, field) {
	switch (field) {
		case 'title':
			return stringifySearchValue(relation?.eventTitle);
		case 'description':
			return stringifySearchValue(relation?.eventDescription);
		case 'notes':
			return stringifySearchValue(relation?.eventNotes);
		case 'price':
			return stringifySearchValue(relation?.eventPrice);
		case 'currency':
			return stringifySearchValue(relation?.eventCurrency);
		case 'locationStart':
			return stringifySearchValue(relation?.eventLocationStart);
		case 'locationEnd':
			return stringifySearchValue(relation?.eventLocationEnd);
		case 'all':
			return [
				relation?.eventTitle,
				relation?.eventDescription,
				relation?.eventNotes,
				relation?.eventPrice,
				relation?.eventCurrency,
				relation?.eventLocationStart,
				relation?.eventLocationEnd
			]
				.map((value) => stringifySearchValue(value))
				.filter(Boolean)
				.join(' ');
		default:
			return '';
	}
}

function matchesSearchText(text, term) {
	return String(text ?? '').toLowerCase().includes(term);
}

function hasEventScopedSearchRows(searchRows) {
	return searchRows.some((searchRow) => {
		const definition =
			PROJECT_HOME_SEARCH_FIELD_DEFINITIONS[searchRow.field] ??
			PROJECT_HOME_SEARCH_FIELD_DEFINITIONS.all;

		return definition?.scope === 'events';
	});
}

function relationMatchesSearchRows(relation, searchRows) {
	if (!Array.isArray(searchRows) || searchRows.length === 0) {
		return true;
	}

	const applicableRows = searchRows.filter((searchRow) => {
		const definition =
			PROJECT_HOME_SEARCH_FIELD_DEFINITIONS[searchRow.field] ??
			PROJECT_HOME_SEARCH_FIELD_DEFINITIONS.all;

		return definition?.scope === 'events';
	});

	if (applicableRows.length === 0) {
		return true;
	}

	return applicableRows.some((searchRow) => {
		const definition =
			PROJECT_HOME_SEARCH_FIELD_DEFINITIONS[searchRow.field] ??
			PROJECT_HOME_SEARCH_FIELD_DEFINITIONS.all;

		if (!definition) {
			return true;
		}

		return matchesSearchText(getRelationSearchText(relation, definition.field ?? 'all'), searchRow.term);
	});
}

function objectMatchesSearchRows(objectRow, relations, searchRows) {
	if (!Array.isArray(searchRows) || searchRows.length === 0) {
		return true;
	}

	return searchRows.some((searchRow) => {
		const definition = PROJECT_HOME_SEARCH_FIELD_DEFINITIONS[searchRow.field] ?? PROJECT_HOME_SEARCH_FIELD_DEFINITIONS.all;

		if (!definition) {
			return true;
		}

		if (definition.scope === 'objects') {
			return matchesSearchText(getObjectSearchText(objectRow, definition.field ?? 'all'), searchRow.term);
		}

		if (definition.scope === 'events') {
			return Array.isArray(relations) && relations.some((relation) => matchesSearchText(getRelationSearchText(relation, definition.field ?? 'all'), searchRow.term));
		}

		return matchesSearchText(getObjectSearchText(objectRow, 'all'), searchRow.term)
			|| (Array.isArray(relations) && relations.some((relation) => matchesSearchText(getRelationSearchText(relation, 'all'), searchRow.term)));
	});
}

function buildRowMap(rows) {
	return new Map(rows.map((row) => [row.id, row]));
}

function buildActorGroups(row, maps) {
	return OBJECT_EVENT_ACTOR_ROLES.map((role) => {
		const actorIds = normalizeIdList(row[role.idsField]);

		return {
			key: role.key,
			label: role.label,
			idsField: role.idsField,
			actorsField: role.actorsField,
			actorIds,
			actors: actorIds.map((entryId) => ({
				id: entryId,
				name: maps.actors.get(entryId) ?? entryId
			}))
		};
	});
}

function buildCombinedActors(actorGroups) {
	const actorMap = new Map();

	for (const actorGroup of actorGroups) {
		for (const actor of actorGroup.actors) {
			if (!actorMap.has(actor.id)) {
				actorMap.set(actor.id, {
					id: actor.id,
					name: actor.name,
					roles: [actorGroup.key],
					roleLabels: [actorGroup.label]
				});
				continue;
			}

			const existingActor = actorMap.get(actor.id);

			if (!existingActor.roles.includes(actorGroup.key)) {
				existingActor.roles.push(actorGroup.key);
				existingActor.roleLabels.push(actorGroup.label);
			}
		}
	}

	return Array.from(actorMap.values());
}

function enrichRelationRow(row, maps) {
	const objectId = row.objectId ?? null;
	const objectRow = objectId ? maps.objectRows.get(objectId) : null;
	const eventRow = maps.eventRows.get(row.eventId) ?? null;
	const object = objectId
		? {
				id: objectId,
				title: maps.objects.get(objectId) ?? objectId,
				media: objectRow?.media ?? []
			}
		: null;
	const referenceIds = normalizeIdList(row.referenceIds);
	const actorGroups = buildActorGroups(row, maps);
	const actors = buildCombinedActors(actorGroups);
	const actorIds = actors.map((actor) => actor.id);
	const actorGroupByKey = Object.fromEntries(actorGroups.map((actorGroup) => [actorGroup.key, actorGroup]));

	return {
		id: row.id,
		eventId: row.eventId,
		eventTitle: maps.events.get(row.eventId) ?? '',
		eventType: eventRow?.type ?? null,
		eventDateEdtf: eventRow?.dateEdtf ?? '',
		eventDateFilterStart: eventRow?.dateFilterStart ?? null,
		eventDateFilterEnd: eventRow?.dateFilterEnd ?? null,
		eventLocationStart: eventRow?.locationStart ?? '',
		eventLocationEnd: eventRow?.locationEnd ?? '',
		eventDescription: eventRow?.description ?? '',
		eventNotes: eventRow?.notes ?? '',
		eventPrice: eventRow?.price ?? '',
		eventCurrency: eventRow?.currency ?? '',
		objectId,
		sortOrder: Number.isFinite(Number(row.sortOrder)) ? Number(row.sortOrder) : 0,
		object,
		objects: object ? [object] : [],
		sourceActorIds: actorGroupByKey.source?.actorIds ?? [],
		sourceActors: actorGroupByKey.source?.actors ?? [],
		targetActorIds: actorGroupByKey.target?.actorIds ?? [],
		targetActors: actorGroupByKey.target?.actors ?? [],
		intermediateActorIds: actorGroupByKey.intermediate?.actorIds ?? [],
		intermediateActors: actorGroupByKey.intermediate?.actors ?? [],
		actorGroups,
		actorIds,
		actors,
		referenceIds,
		references: referenceIds.map((entryId) => {
			const referenceRow = maps.referenceRows.get(entryId);

			return {
				id: entryId,
				title: maps.references.get(entryId) ?? entryId,
				media: referenceRow?.media ?? []
			};
		}),
		notes: row.notes,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt
	};
}

function compareObjectEventSortOrder(left, right) {
	const leftOrder = Number.isFinite(Number(left?.sortOrder)) ? Number(left.sortOrder) : Number.MAX_SAFE_INTEGER;
	const rightOrder = Number.isFinite(Number(right?.sortOrder)) ? Number(right.sortOrder) : Number.MAX_SAFE_INTEGER;

	if (leftOrder !== rightOrder) {
		return leftOrder - rightOrder;
	}

	const leftCreatedAt = String(left?.createdAt ?? '');
	const rightCreatedAt = String(right?.createdAt ?? '');

	if (leftCreatedAt !== rightCreatedAt) {
		return leftCreatedAt.localeCompare(rightCreatedAt);
	}

	return String(left?.id ?? '').localeCompare(String(right?.id ?? ''));
}

export async function getEnrichedObjectEventRows(projectId) {
	const db = await getDb();
	const [relationRows, objectRows, eventRows, actorRows, referenceRows] = await Promise.all([
		db
			.select()
			.from(objectEvents)
			.where(eq(objectEvents.projectId, projectId))
			.orderBy(desc(objectEvents.updatedAt)),
		listRecords('objects', projectId),
		listRecords('events', projectId),
		listRecords('actors', projectId),
		listRecords('references', projectId)
	]);

	const maps = {
		objects: buildLabelMap(objectRows, 'title'),
		objectRows: buildRowMap(objectRows),
		events: buildLabelMap(eventRows, 'title', () => 'untitled'),
		eventRows: buildRowMap(eventRows),
		actors: buildLabelMap(actorRows, 'name'),
		references: buildLabelMap(referenceRows, 'title'),
		referenceRows: buildRowMap(referenceRows)
	};

	return relationRows.map((row) => enrichRelationRow(row, maps));
}

// Fetches enriched rows plus entity options in one pass, so the route can share
// the data between getProjectObjectsWithEventsPage, getProjectFilterFacets, and
// getProjectContextOptions instead of fetching everything three times.
export async function getProjectHomeData(projectId) {
	const db = await getDb();
	const [relationRows, objectRows, eventRows, actorRows, referenceRows] = await Promise.all([
		db
			.select()
			.from(objectEvents)
			.where(eq(objectEvents.projectId, projectId))
			.orderBy(desc(objectEvents.updatedAt)),
		listRecords('objects', projectId),
		listRecords('events', projectId),
		listRecords('actors', projectId),
		listRecords('references', projectId)
	]);

	const maps = {
		objects: buildLabelMap(objectRows, 'title'),
		objectRows: buildRowMap(objectRows),
		events: buildLabelMap(eventRows, 'title', () => 'untitled'),
		eventRows: buildRowMap(eventRows),
		actors: buildLabelMap(actorRows, 'name'),
		references: buildLabelMap(referenceRows, 'title'),
		referenceRows: buildRowMap(referenceRows)
	};

	const enrichedRows = relationRows.map((row) => enrichRelationRow(row, maps));

	function toOptions(rows, field, emptyFallback = null) {
		return rows.map((row) => {
			const label = String(row[field] ?? '').trim();
			return {
				value: row.id,
				label: label || (emptyFallback ?? row.id)
			};
		});
	}

	return {
		enrichedRows,
		entityOptions: {
			objects: toOptions(objectRows, 'title'),
			events: toOptions(eventRows, 'title', 'untitled'),
			actors: toOptions(actorRows, 'name'),
			references: toOptions(referenceRows, 'title')
		}
	};
}

export async function listRecords(entity, projectId, options = {}) {
	const db = await getDb();
	const table = getTable(entity);
	const scopeFilter = getScopeFilter(entity, projectId);
	const pagination = normalizePaginationOptions(options);
	const textSearch = getTextSearchParts(entity, table, options);

	const titleField = ENTITY_CONFIG[entity].titleField;
	const orderField = table[titleField] ?? table.updatedAt;
	const filters = [scopeFilter, textSearch?.condition].filter(Boolean);
	const query = db.select().from(table);
	let orderedQuery = filters.length ? query.where(and(...filters)) : query;

	orderedQuery = textSearch
		? orderedQuery.orderBy(desc(textSearch.rank), asc(orderField))
		: orderedQuery.orderBy(asc(orderField));

	if (pagination) {
		orderedQuery = orderedQuery.limit(pagination.pageSize).offset(pagination.offset);
	}

	const rows = await orderedQuery;

	if (options.includeRelationCounts) {
		return addRelationCountsToRecords(entity, projectId, rows);
	}

	return rows;
}

export async function listRecentRecords(entity, projectId, limit = 5) {
	const db = await getDb();
	const table = getTable(entity);
	const scopeFilter = getScopeFilter(entity, projectId);
	const query = scopeFilter ? db.select().from(table).where(scopeFilter) : db.select().from(table);
	return query.orderBy(desc(table.updatedAt)).limit(limit);
}

export async function countRecords(entity, projectId, options = {}) {
	const db = await getDb();
	const table = getTable(entity);
	const scopeFilter = getScopeFilter(entity, projectId);
	const textSearch = getTextSearchParts(entity, table, options);
	const filters = [scopeFilter, textSearch?.condition].filter(Boolean);
	const query = filters.length
		? db.select({ count: count() }).from(table).where(and(...filters))
		: db.select({ count: count() }).from(table);

	const [result] = await query;
	return Number(result?.count ?? 0);
}

export async function getRecordById(entity, id, projectId) {
	const db = await getDb();
	const table = getTable(entity);
	const filters = [eq(table.id, id)];

	if (ENTITY_CONFIG[entity]?.projectScoped) {
		filters.push(getScopeFilter(entity, projectId));
	}

	const [record] = await db
		.select()
		.from(table)
		.where(and(...filters))
		.limit(1);

	return record ?? null;
}

// When writing an `events` row that includes an EDTF date, precompute
// sortable/filterable ISO date bounds so filtering never has to re-parse the
// EDTF string on read.
function withEventDateFilterColumns(entity, values) {
	if (entity !== 'events' || !values || !('dateEdtf' in values)) {
		return values;
	}

	return { ...values, ...toEventDateFilterColumns(values.dateEdtf) };
}

export async function createRecord(entity, values) {
	const db = await getDb();
	const table = getTable(entity);
	const [record] = await db.insert(table).values(withEventDateFilterColumns(entity, values)).returning();
	return record;
}

export async function createRecords(entity, values) {
	const db = await getDb();
	const table = getTable(entity);
	return db.insert(table).values(values.map((entry) => withEventDateFilterColumns(entity, entry))).returning();
}

export async function getDashboardSummary(projectId) {
	const scopedEntities = getScopedEntities();
	const counts = {};

	counts.projects = await countRecords('projects');

	if (projectId) {
		for (const entity of scopedEntities) {
			counts[entity] = await countRecords(entity, projectId);
		}
	}

	return counts;
}

export async function getRecentItemsPerEntity(projectId, limit = 5) {
	const scopedEntities = getScopedEntities();
	const results = await Promise.all(
		scopedEntities.map((entity) => listRecentRecords(entity, projectId, limit))
	);
	return Object.fromEntries(scopedEntities.map((entity, i) => [entity, results[i]]));
}

// Validates a plain YYYY-MM-DD filter value and returns it as-is, so it can be
// compared lexicographically against the precomputed `date_filter_start` /
// `date_filter_end` columns (also plain ISO date strings) without any Date
// parsing on the hot path.
function toFilterDate(value) {
	const trimmed = String(value ?? '').trim();
	if (!trimmed) {
		return null;
	}

	const date = new Date(`${trimmed}T00:00:00Z`);
	return Number.isFinite(date.getTime()) ? trimmed : null;
}

function normalizeStringArray(values) {
	if (Array.isArray(values)) {
		return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
	}

	const single = String(values ?? '').trim();
	return single ? [single] : [];
}

function eventMatchesFilters(relation, filters) {
	if (Array.isArray(filters.eventTypes) && filters.eventTypes.length > 0 && !filters.eventTypes.includes(relation.eventType)) {
		return false;
	}

	if (!filters.eventDateFrom && !filters.eventDateTo) {
		return true;
	}

	if (!relation.eventDateFilterStart || !relation.eventDateFilterEnd) {
		return false;
	}

	// ISO (YYYY-MM-DD) date strings compare correctly with plain string
	// comparison, so this avoids re-parsing the EDTF value on every check.
	if (filters.eventDateFrom && relation.eventDateFilterEnd < filters.eventDateFrom) {
		return false;
	}

	if (filters.eventDateTo && relation.eventDateFilterStart > filters.eventDateTo) {
		return false;
	}

	return true;
}

function getRoleActorIds(relation, role) {
	const ids = relation?.[role.idsField];
	return Array.isArray(ids) ? ids.map((id) => String(id ?? '').trim()).filter(Boolean) : [];
}

function relationMatchesActorFilters(relation, actorIds, actorRoleFilters) {
	const normalizedActorIds = normalizeStringArray(actorIds);
	const normalizedActorRoleFilters = normalizeObjectEventActorRoleFilters(actorRoleFilters);

	if (normalizedActorIds.length === 0 && normalizedActorRoleFilters.length === 0) {
		return true;
	}

	const relationActorIds = new Set();
	const relationActorIdsByRole = new Map();

	for (const role of OBJECT_EVENT_ACTOR_ROLES) {
		const idsForRole = getRoleActorIds(relation, role);
		relationActorIdsByRole.set(role.key, new Set(idsForRole));

		for (const actorId of idsForRole) {
			relationActorIds.add(actorId);
		}
	}

	if (normalizedActorIds.some((actorId) => relationActorIds.has(actorId))) {
		return true;
	}

	return normalizedActorRoleFilters.some((filterValue) => {
		const parsedFilter = parseObjectEventActorRoleFilter(filterValue);
		return Boolean(parsedFilter && relationActorIdsByRole.get(parsedFilter.roleKey)?.has(parsedFilter.actorId));
	});
}

function relationMatchesFilters(relation, filters = {}) {
	const searchRows = Array.isArray(filters.searchRows)
		? filters.searchRows
		: normalizeSearchRows(filters.searchFields, filters.searchTerms);
	const relationFilters = {
		eventTypes: normalizeStringArray(filters.eventTypes),
		eventDateFrom: filters.eventDateFrom ?? null,
		eventDateTo: filters.eventDateTo ?? null
	};

	return (
		eventMatchesFilters(relation, relationFilters)
		&& relationMatchesActorFilters(relation, filters.actorIds, filters.actorRoles)
		&& relationMatchesSearchRows(relation, searchRows)
	);
}

function objectHasMatchingRelation(relations, filters) {
	const eventTypes = normalizeStringArray(filters.eventTypes);
	const actorIds = normalizeStringArray(filters.actorIds);
	const actorRoles = normalizeObjectEventActorRoleFilters(filters.actorRoles);
	const searchRows = Array.isArray(filters.searchRows)
		? filters.searchRows
		: normalizeSearchRows(filters.searchFields, filters.searchTerms);

	if (
		eventTypes.length === 0
		&& !filters.eventDateFrom
		&& !filters.eventDateTo
		&& actorIds.length === 0
		&& actorRoles.length === 0
		&& !hasEventScopedSearchRows(searchRows)
	) {
		return true;
	}

	if (!Array.isArray(relations) || relations.length === 0) {
		return false;
	}

	return relations.some((relation) => relationMatchesFilters(relation, {
		...filters,
		eventTypes,
		actorIds,
		actorRoles,
		searchRows
	}));
}

function groupRelationsByObjectId(relationRows, objectIds) {
	const grouped = new Map();

	for (const relation of relationRows) {
		if (!relation.objectId || !objectIds.has(relation.objectId)) {
			continue;
		}

		if (!grouped.has(relation.objectId)) {
			grouped.set(relation.objectId, []);
		}

		grouped.get(relation.objectId).push(relation);
	}

	return grouped;
}

async function buildProjectObjectsWithEvents(projectId, options = {}) {
	const objectIdFilters = normalizeStringArray(options.objectIds ?? options.objectId);
	const ownerIdFilters = normalizeStringArray(options.ownerIds ?? options.ownerId);
	const eventTypeFilters = normalizeStringArray(options.eventTypes ?? options.eventType);
	const actorIdFilters = normalizeStringArray(options.actorIds ?? options.actorId);
	const actorRoleFilters = normalizeObjectEventActorRoleFilters(options.actorRoles ?? options.actorRole);
	const eventDateFrom = toFilterDate(options.eventDateFrom);
	const eventDateTo = toFilterDate(options.eventDateTo);
	const searchRows = normalizeSearchRows(options.searchFields ?? options.searchField, options.searchTerms ?? options.searchTerm);
	const [objectRows, relationRows] = await Promise.all([
		listRecords('objects', projectId),
		options.enrichedRows ?? getEnrichedObjectEventRows(projectId)
	]);
	const allObjectIds = new Set(objectRows.map((row) => row.id));
	const relationsByObjectId = groupRelationsByObjectId(relationRows, allObjectIds);

	const filteredObjects = objectRows.filter((row) => {
		const objectId = String(row.id ?? '').trim();
		const ownerId = String(row.ownerId ?? '').trim();

		if (objectIdFilters.length > 0 && !objectIdFilters.includes(objectId)) {
			return false;
		}

		if (ownerIdFilters.length > 0 && !ownerIdFilters.includes(ownerId)) {
			return false;
		}

		return true;
	});
	const eventFilters = {
		eventTypes: eventTypeFilters,
		eventDateFrom,
		eventDateTo,
		actorIds: actorIdFilters,
		actorRoles: actorRoleFilters,
		searchRows
	};
	const hasRelationFilters = Boolean(
		eventTypeFilters.length > 0 || eventDateFrom || eventDateTo || actorIdFilters.length > 0 || actorRoleFilters.length > 0 || hasEventScopedSearchRows(searchRows)
	);
	const selectedObjectRows = filteredObjects.filter((objectRow) => {
		const relations = relationsByObjectId.get(objectRow.id) ?? [];

		return objectMatchesSearchRows(objectRow, relations, searchRows)
			&& objectHasMatchingRelation(relations, eventFilters);
	});
	const selectedObjectIds = new Set(selectedObjectRows.map((row) => row.id));
	const linkedEventsByObjectId = new Map();

	for (const relation of relationRows) {
		if (!relation.objectId || !selectedObjectIds.has(relation.objectId)) {
			continue;
		}

		if (hasRelationFilters && !relationMatchesFilters(relation, eventFilters)) {
			continue;
		}

		if (!linkedEventsByObjectId.has(relation.objectId)) {
			linkedEventsByObjectId.set(relation.objectId, []);
		}

		linkedEventsByObjectId.get(relation.objectId).push(relation);
	}

	for (const linkedEvents of linkedEventsByObjectId.values()) {
		linkedEvents.sort(compareObjectEventSortOrder);
	}

	const objectsWithEvents = selectedObjectRows.map((objectRow) => ({
		...objectRow,
		importMedia: objectRow.importMedia ?? [],
		media: objectRow.media ?? [],
		linkedEvents: linkedEventsByObjectId.get(objectRow.id) ?? []
	}));

	return objectsWithEvents;
}

export async function listProjectObjectsWithEvents(projectId, options = {}) {
	return buildProjectObjectsWithEvents(projectId, options);
}

export async function listProjectObjectsWithEventsPage(projectId, options = {}) {
	const allObjects = await buildProjectObjectsWithEvents(projectId, options);
	const pagination = normalizePaginationOptions(options) ?? {
		page: 1,
		pageSize: 100,
		offset: 0
	};
	const items = allObjects.slice(pagination.offset, pagination.offset + pagination.pageSize);

	return {
		items,
		totalCount: allObjects.length,
		page: pagination.page,
		pageSize: pagination.pageSize,
		hasMore: pagination.offset + items.length < allObjects.length
	};
}

// ---------------------------------------------------------------------------
// New SQL-backed query functions (coexist alongside old JS-based ones)
// ---------------------------------------------------------------------------

// Build event-level filter conditions. Uses inArray for array params (so
// PGlite receives proper IN ($1, $2) binding) and sql` for scalar/jsonb ops.
// References tables by Drizzle column objects (e.g. ${events.type}) which
// resolve to actual table names, not aliases — so they work in any context.
function buildEventFilterConditions(eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters) {
	const conditions = [];

	if (Array.isArray(eventTypeFilters) && eventTypeFilters.length > 0) {
		conditions.push(inArray(events.type, eventTypeFilters));
	}
	if (eventDateFrom) {
		conditions.push(sql`${events.dateFilterEnd} >= ${eventDateFrom}`);
	}
	if (eventDateTo) {
		conditions.push(sql`${events.dateFilterStart} <= ${eventDateTo}`);
	}
	if (Array.isArray(actorIdFilters) && actorIdFilters.length > 0) {
		// Use per-actor `?` conditions (jsonb ? text) instead of `?|` with
		// text[] — the latter has binding issues with PGlite. Each UUID is
		// bound as a separate `$n` parameter, which is fine since this array
		// is always small (user-selected).
		const perActorConditions = [];
		for (const actorId of actorIdFilters) {
			perActorConditions.push(sql`${objectEvents.sourceActorIds} ? ${actorId}`);
			perActorConditions.push(sql`${objectEvents.targetActorIds} ? ${actorId}`);
			perActorConditions.push(sql`${objectEvents.intermediateActorIds} ? ${actorId}`);
		}
		conditions.push(sql`(${sql.join(perActorConditions, sql` OR `)})`);
	}
	if (Array.isArray(actorRoleFilters) && actorRoleFilters.length > 0) {
		const roleConditions = [];
		for (const filterValue of actorRoleFilters) {
			const parsed = parseObjectEventActorRoleFilter(filterValue);
			if (!parsed) continue;
			const column = parsed.roleKey === 'source'
				? objectEvents.sourceActorIds
				: parsed.roleKey === 'target'
					? objectEvents.targetActorIds
					: objectEvents.intermediateActorIds;
			roleConditions.push(sql`${column} ? ${parsed.actorId}`);
		}
		if (roleConditions.length > 0) {
			conditions.push(sql`(${sql.join(roleConditions, sql` OR `)})`);
		}
	}

	return conditions;
}

// Single-query paginated fetch using a Drizzle CTE for object-level pagination.
// All structured filters applied via SQL (inArray for arrays, sql` for scalars).
// Text search kept as JS post-filter on the reduced result set.
export async function queryProjectObjectsWithEventsPage(projectId, options = {}) {
	const objectIdFilters = normalizeStringArray(options.objectIds);
	const ownerIdFilters = normalizeStringArray(options.ownerIds);
	const eventTypeFilters = normalizeStringArray(options.eventTypes);
	const actorIdFilters = normalizeStringArray(options.actorIds);
	const actorRoleFilters = normalizeObjectEventActorRoleFilters(options.actorRoles);
	const eventDateFrom = toFilterDate(options.eventDateFrom);
	const eventDateTo = toFilterDate(options.eventDateTo);
	const searchRows = normalizeSearchRows(
		options.searchFields ?? options.searchField,
		options.searchTerms ?? options.searchTerm
	);
	const hasActiveTextSearch = searchRows.length > 0;

	const pagination = normalizePaginationOptions(options);
	const pageSize = pagination?.pageSize ?? 100;
	const page = pagination?.page ?? 1;
	const offset = pagination?.offset ?? 0;

	const db = await getDb();

	// ---- Object-level filter conditions ----
	const objConds = [eq(objects.projectId, projectId)];
	if (objectIdFilters.length > 0) objConds.push(inArray(objects.id, objectIdFilters));
	if (ownerIdFilters.length > 0) objConds.push(inArray(objects.ownerId, ownerIdFilters));

	// ---- Event-level filter conditions ----
	const eventConds = buildEventFilterConditions(
		eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters
	);
	const hasEventFilters = eventConds.length > 0;

	// ---- CTE: paginated matching objects ----
	const cteConds = [...objConds];
	if (hasEventFilters) {
		cteConds.push(sql`EXISTS (
			SELECT 1
			FROM ${objectEvents}
			INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
			WHERE ${objectEvents.objectId} = ${objects.id}
				AND ${objectEvents.projectId} = ${projectId}
				AND ${and(...eventConds)}
		)`);
	}

	const matchingObjectsCte = db.$with('matching_objects').as(
		db.select()
			.from(objects)
			.where(and(...cteConds))
			.orderBy(asc(objects.title), asc(objects.id))
			.limit(pageSize + 1)
			.offset(offset)
	);

	// ---- Main query: CTE rows JOINed with object_events + events ----
	const rows = await db.with(matchingObjectsCte)
		.select({
			objId: matchingObjectsCte.id,
			objTitle: matchingObjectsCte.title,
			objInventoryNumber: matchingObjectsCte.inventoryNumber,
			objOwnerId: matchingObjectsCte.ownerId,
			objMedia: matchingObjectsCte.media,
			objMetadata: matchingObjectsCte.metadata,
			objLink: matchingObjectsCte.link,
			objImportMedia: matchingObjectsCte.importMedia,
			objCreatedAt: matchingObjectsCte.createdAt,
			objUpdatedAt: matchingObjectsCte.updatedAt,
			oeId: objectEvents.id,
			oeEventId: objectEvents.eventId,
			oeObjectId: objectEvents.objectId,
			oeSortOrder: objectEvents.sortOrder,
			oeNotes: objectEvents.notes,
			oeSourceActorIds: objectEvents.sourceActorIds,
			oeTargetActorIds: objectEvents.targetActorIds,
			oeIntermediateActorIds: objectEvents.intermediateActorIds,
			oeReferenceIds: objectEvents.referenceIds,
			oeCreatedAt: objectEvents.createdAt,
			oeUpdatedAt: objectEvents.updatedAt,
			eventTitle: events.title,
			eventType: events.type,
			eventDateEdtf: events.dateEdtf,
			eventDateFilterStart: events.dateFilterStart,
			eventDateFilterEnd: events.dateFilterEnd,
			eventLocationStart: events.locationStart,
			eventLocationEnd: events.locationEnd,
			eventDescription: events.description,
			eventNotes: events.notes,
			eventPrice: events.price,
			eventCurrency: events.currency
		})
		.from(matchingObjectsCte)
		.innerJoin(objectEvents, eq(objectEvents.objectId, matchingObjectsCte.id))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(
			eq(objectEvents.projectId, projectId),
			eq(events.projectId, projectId),
			...eventConds
		))
		.orderBy(asc(matchingObjectsCte.title), asc(objectEvents.sortOrder));

	// ---- Count query (lightweight, no CTE needed) ----
	const countConds = [...objConds];
	if (hasEventFilters) {
		countConds.push(sql`EXISTS (
			SELECT 1
			FROM ${objectEvents}
			INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
			WHERE ${objectEvents.objectId} = ${objects.id}
				AND ${objectEvents.projectId} = ${projectId}
				AND ${and(...eventConds)}
		)`);
	}
	const [countResult] = await db
		.select({ count: countDistinct(objects.id) })
		.from(objects)
		.where(and(...countConds));
	const totalCount = Number(countResult?.count ?? 0);

	// ---- Enrich: group linked events by object, resolve actor/reference names ----
	const objectRowMap = new Map();
	const linkedEventsByObjectId = new Map();

	for (const row of rows) {
		const id = row.objId;
		if (!objectRowMap.has(id)) {
			objectRowMap.set(id, {
				id,
				title: row.objTitle,
				inventoryNumber: row.objInventoryNumber,
				ownerId: row.objOwnerId,
				media: row.objMedia ?? [],
				metadata: row.objMetadata,
				link: row.objLink,
				importMedia: row.objImportMedia ?? [],
				createdAt: row.objCreatedAt,
				updatedAt: row.objUpdatedAt,
				linkedEvents: []
			});
			linkedEventsByObjectId.set(id, []);
		}

		linkedEventsByObjectId.get(id).push({
			id: row.oeId,
			eventId: row.oeEventId,
			objectId: row.oeObjectId,
			eventTitle: row.eventTitle ?? '',
			eventType: row.eventType ?? null,
			eventDateEdtf: row.eventDateEdtf ?? '',
			eventDateFilterStart: row.eventDateFilterStart ?? null,
			eventDateFilterEnd: row.eventDateFilterEnd ?? null,
			eventLocationStart: row.eventLocationStart ?? '',
			eventLocationEnd: row.eventLocationEnd ?? '',
			eventDescription: row.eventDescription ?? '',
			eventNotes: row.eventNotes ?? '',
			eventPrice: row.eventPrice ?? '',
			eventCurrency: row.eventCurrency ?? '',
			sortOrder: Number.isFinite(Number(row.oeSortOrder)) ? Number(row.oeSortOrder) : 0,
			notes: row.oeNotes ?? '',
			createdAt: row.oeCreatedAt ?? '',
			updatedAt: row.oeUpdatedAt ?? '',
			sourceActorIds: normalizeIdList(row.oeSourceActorIds),
			targetActorIds: normalizeIdList(row.oeTargetActorIds),
			intermediateActorIds: normalizeIdList(row.oeIntermediateActorIds),
			referenceIds: normalizeIdList(row.oeReferenceIds)
		});
	}

	// Actor name enrichment (single project-wide query)
	const actorRows = await db
		.select({ id: actors.id, name: actors.name })
		.from(actors)
		.where(eq(actors.projectId, projectId));
	const actorNameMap = new Map(actorRows.map(a => [a.id, a.name]));

	// Reference enrichment (single project-wide query)
	const refRows = await db
		.select({ id: references.id, title: references.title, media: references.media })
		.from(references)
		.where(eq(references.projectId, projectId));
	const refTitleMap = new Map(refRows.map(r => [r.id, r.title]));
	const refMediaMap = new Map(refRows.map(r => [r.id, r.media]));

	// Build final objects with enriched linked events
	const resultObjects = [];
	for (const [id, obj] of objectRowMap) {
		const linkedEvents = linkedEventsByObjectId.get(id) ?? [];

		for (const ev of linkedEvents) {
			const actorGroups = OBJECT_EVENT_ACTOR_ROLES.map(role => {
				const ids = ev[role.idsField] ?? [];
				return {
					key: role.key,
					label: role.label,
					idsField: role.idsField,
					actorsField: role.actorsField,
					actorIds: ids,
					actors: ids.map(aid => ({ id: aid, name: actorNameMap.get(aid) ?? aid }))
				};
			});
			const combinedActors = buildCombinedActors(actorGroups);

			ev.actorGroups = actorGroups;
			ev.actorIds = combinedActors.map(a => a.id);
			ev.actors = combinedActors;
			ev.sourceActors = actorGroups.find(g => g.key === 'source')?.actors ?? [];
			ev.targetActors = actorGroups.find(g => g.key === 'target')?.actors ?? [];
			ev.intermediateActors = actorGroups.find(g => g.key === 'intermediate')?.actors ?? [];
			ev.object = { id, title: obj.title, media: obj.media };
			ev.objects = [{ id, title: obj.title, media: obj.media }];
			ev.references = (ev.referenceIds ?? []).map(rid => ({
				id: rid,
				title: refTitleMap.get(rid) ?? rid,
				media: refMediaMap.get(rid) ?? []
			}));
		}

		linkedEvents.sort(compareObjectEventSortOrder);

		resultObjects.push({
			...obj,
			linkedEvents
		});
	}

	// Apply text search post-filter
	if (hasActiveTextSearch) {
		return {
			items: resultObjects.filter(obj => objectMatchesSearchRows(obj, obj.linkedEvents, searchRows)),
			totalCount,
			page,
			pageSize,
			hasMore: rows.length > pageSize
		};
	}

	return {
		items: resultObjects,
		totalCount,
		page,
		pageSize,
		hasMore: rows.length > pageSize
	};
}

// Facet computation using SQL GROUP BY for event type and owner,
// JS aggregation for actor facet.
export async function queryProjectObjectFilterFacets(projectId, options = {}) {
	const objectIdFilters = normalizeStringArray(options.objectIds);
	const ownerIdFilters = normalizeStringArray(options.ownerIds);
	const eventTypeFilters = normalizeStringArray(options.eventTypes);
	const actorIdFilters = normalizeStringArray(options.actorIds);
	const actorRoleFilters = normalizeObjectEventActorRoleFilters(options.actorRoles);
	const eventDateFrom = toFilterDate(options.eventDateFrom);
	const eventDateTo = toFilterDate(options.eventDateTo);
	const searchRows = normalizeSearchRows(
		options.searchFields ?? options.searchField,
		options.searchTerms ?? options.searchTerm
	);

	const db = await getDb();

	// ---- Shared base condition builder (excludes each facet's own dimension) ----
	function buildBaseConditions(exclude = {}) {
		const conditions = [eq(objectEvents.projectId, projectId)];

		if (objectIdFilters.length > 0) {
			conditions.push(inArray(objects.id, objectIdFilters));
		}
		if (ownerIdFilters.length > 0 && !exclude.owner) {
			conditions.push(inArray(objects.ownerId, ownerIdFilters));
		}
		if (eventTypeFilters.length > 0 && !exclude.eventType) {
			conditions.push(inArray(events.type, eventTypeFilters));
		}
		if (eventDateFrom) {
			conditions.push(sql`${events.dateFilterEnd} >= ${eventDateFrom}`);
		}
		if (eventDateTo) {
			conditions.push(sql`${events.dateFilterStart} <= ${eventDateTo}`);
		}
		if (actorIdFilters.length > 0 && !exclude.actor) {
			const perActorConditions = [];
			for (const actorId of actorIdFilters) {
				perActorConditions.push(sql`${objectEvents.sourceActorIds} ? ${actorId}`);
				perActorConditions.push(sql`${objectEvents.targetActorIds} ? ${actorId}`);
				perActorConditions.push(sql`${objectEvents.intermediateActorIds} ? ${actorId}`);
			}
			conditions.push(sql`(${sql.join(perActorConditions, sql` OR `)})`);
		}
		if (actorRoleFilters.length > 0 && !exclude.actor) {
			const roleConds = [];
			for (const filterValue of actorRoleFilters) {
				const parsed = parseObjectEventActorRoleFilter(filterValue);
				if (!parsed) continue;
				const column = parsed.roleKey === 'source'
					? objectEvents.sourceActorIds
					: parsed.roleKey === 'target'
						? objectEvents.targetActorIds
						: objectEvents.intermediateActorIds;
				roleConds.push(sql`${column} ? ${parsed.actorId}`);
			}
			if (roleConds.length > 0) {
				conditions.push(sql`(${sql.join(roleConds, sql` OR `)})`);
			}
		}

		return conditions;
	}

	// ---- 1. Event type facet ----
	const eventTypeRows = await db
		.select({
			type: events.type,
			count: countDistinct(objects.id)
		})
		.from(objects)
		.innerJoin(objectEvents, eq(objectEvents.objectId, objects.id))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(...buildBaseConditions({ eventType: true })))
		.groupBy(events.type);

	const eventTypeFacetCounts = Object.fromEntries(
		EVENT_TYPE_VALUES.map(t => [t, 0])
	);
	for (const row of eventTypeRows) {
		eventTypeFacetCounts[row.type] = Number(row.count);
	}

	// ---- 2. Owner facet ----
	const hasEventOrActorFilters = eventTypeFilters.length > 0 || !!eventDateFrom || !!eventDateTo
		|| actorIdFilters.length > 0 || actorRoleFilters.length > 0;

	let ownerQuery = db
		.select({
			ownerId: objects.ownerId,
			ownerName: actors.name,
			count: countDistinct(objects.id)
		})
		.from(objects)
		.leftJoin(actors, eq(actors.id, objects.ownerId));

	if (hasEventOrActorFilters) {
		ownerQuery = ownerQuery
			.innerJoin(objectEvents, eq(objectEvents.objectId, objects.id))
			.innerJoin(events, eq(events.id, objectEvents.eventId))
			.where(and(...buildBaseConditions({ owner: true })));
	} else {
		const ownerObjConds = [eq(objects.projectId, projectId)];
		if (objectIdFilters.length > 0) ownerObjConds.push(inArray(objects.id, objectIdFilters));
		if (ownerIdFilters.length > 0) ownerObjConds.push(inArray(objects.ownerId, ownerIdFilters));
		ownerQuery = ownerQuery.where(and(...ownerObjConds));
	}

	const ownerRows = await ownerQuery.groupBy(objects.ownerId, actors.name);

	const ownerFacetItems = ownerRows
		.filter(row => row.ownerId)
		.map(row => ({
			id: row.ownerId,
			name: row.ownerName ?? row.ownerId,
			totalCount: Number(row.count)
		}))
		.sort((a, b) => b.totalCount !== a.totalCount ? b.totalCount - a.totalCount : String(a.name).localeCompare(String(b.name)));

	// ---- 3. Actor facet ----
	const actorRows = await db
		.select({
			objectId: objectEvents.objectId,
			sourceActorIds: objectEvents.sourceActorIds,
			targetActorIds: objectEvents.targetActorIds,
			intermediateActorIds: objectEvents.intermediateActorIds
		})
		.from(objectEvents)
		.innerJoin(objects, eq(objects.id, objectEvents.objectId))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(...buildBaseConditions({ actor: true })));

	const actorNameRows = await db
		.select({ id: actors.id, name: actors.name })
		.from(actors)
		.where(eq(actors.projectId, projectId));
	const actorNameMap = new Map(actorNameRows.map(a => [a.id, a.name]));

	const actorFacetMap = new Map();
	for (const row of actorRows) {
		for (const role of OBJECT_EVENT_ACTOR_ROLES) {
			for (const actorId of normalizeIdList(row[role.idsField])) {
				if (!actorFacetMap.has(actorId)) {
					actorFacetMap.set(actorId, {
						id: actorId,
						name: actorNameMap.get(actorId) ?? actorId,
						totalCount: 0,
						roleCounts: Object.fromEntries(OBJECT_EVENT_ACTOR_ROLES.map(r => [r.key, 0])),
						_objectRoles: new Set()
					});
				}
				actorFacetMap.get(actorId)._objectRoles.add(`${row.objectId}:${role.key}`);
			}
		}
	}

	for (const entry of actorFacetMap.values()) {
		const byRole = new Map();
		for (const key of entry._objectRoles) {
			const [oid, roleKey] = key.split(':');
			if (!byRole.has(roleKey)) byRole.set(roleKey, new Set());
			byRole.get(roleKey).add(oid);
		}
		const all = new Set();
		for (const s of byRole.values()) for (const oid of s) all.add(oid);
		entry.totalCount = all.size;
		for (const [rk, s] of byRole) entry.roleCounts[rk] = s.size;
		delete entry._objectRoles;
	}

	const actorFacetItems = Array.from(actorFacetMap.values())
		.filter(e => e.totalCount > 0)
		.sort((a, b) => b.totalCount !== a.totalCount ? b.totalCount - a.totalCount : String(a.name).localeCompare(String(b.name)));

	return { ownerFacetItems, eventTypeFacetCounts, actorFacetItems };
}

export async function getProjectObjectFilterFacets(projectId, options = {}) {
	const objectIdFilters = normalizeStringArray(options.objectIds ?? options.objectId);
	const ownerIdFilters = normalizeStringArray(options.ownerIds ?? options.ownerId);
	const eventTypeFilters = normalizeStringArray(options.eventTypes ?? options.eventType);
	const actorIdFilters = normalizeStringArray(options.actorIds ?? options.actorId);
	const actorRoleFilters = normalizeObjectEventActorRoleFilters(options.actorRoles ?? options.actorRole);
	const eventDateFrom = toFilterDate(options.eventDateFrom);
	const eventDateTo = toFilterDate(options.eventDateTo);
	const searchRows = normalizeSearchRows(options.searchFields ?? options.searchField, options.searchTerms ?? options.searchTerm);
	const [objectRows, relationRows, actorRows] = await Promise.all([
		listRecords('objects', projectId),
		options.enrichedRows ?? getEnrichedObjectEventRows(projectId),
		listRecords('actors', projectId)
	]);
	const allObjectIds = new Set(objectRows.map((row) => row.id));
	const relationsByObjectId = groupRelationsByObjectId(relationRows, allObjectIds);
	const eventTypeFacetCounts = Object.fromEntries(EVENT_TYPE_VALUES.map((eventType) => [eventType, 0]));
	const ownerFacetById = new Map(
		actorRows.map((actor) => [
			actor.id,
			{
				id: actor.id,
				name: actor.name || actor.id,
				totalCount: 0
			}
		])
	);
	const actorFacetById = new Map(
		actorRows.map((actor) => [
			actor.id,
			{
				id: actor.id,
				name: actor.name || actor.id,
				totalCount: 0,
				roleCounts: Object.fromEntries(OBJECT_EVENT_ACTOR_ROLES.map((role) => [role.key, 0]))
			}
		])
	);

	function objectPassesOwner(objectRow, forcedOwnerIds = null) {
		const expectedOwnerIds = forcedOwnerIds ?? ownerIdFilters;
		if (!Array.isArray(expectedOwnerIds) || expectedOwnerIds.length === 0) {
			return true;
		}

		return expectedOwnerIds.includes(String(objectRow.ownerId ?? '').trim());
	}

	function objectPassesObjectSelection(objectRow) {
		if (objectIdFilters.length === 0) {
			return true;
		}

		return objectIdFilters.includes(String(objectRow.id ?? '').trim());
	}

	function objectPassesSearch(objectRow) {
		const relations = relationsByObjectId.get(objectRow.id) ?? [];
		return objectMatchesSearchRows(objectRow, relations, searchRows);
	}

	function objectPassesRelation(objectRow, forcedRelationFilters = {}) {
		const relations = relationsByObjectId.get(objectRow.id) ?? [];
		return objectHasMatchingRelation(relations, {
			eventTypes: forcedRelationFilters.eventTypes ?? eventTypeFilters,
			eventDateFrom: forcedRelationFilters.eventDateFrom ?? eventDateFrom,
			eventDateTo: forcedRelationFilters.eventDateTo ?? eventDateTo,
			actorIds: forcedRelationFilters.actorIds ?? actorIdFilters,
			actorRoles: forcedRelationFilters.actorRoles ?? actorRoleFilters,
			searchRows
		});
	}

	for (const objectRow of objectRows) {
		if (!objectPassesObjectSelection(objectRow)) {
			continue;
		}

		const relations = relationsByObjectId.get(objectRow.id) ?? [];

		if (objectPassesSearch(objectRow) && objectPassesRelation(objectRow) && objectPassesOwner(objectRow, [])) {
			const ownerId = String(objectRow.ownerId ?? '').trim();

			if (ownerId) {
				if (!ownerFacetById.has(ownerId)) {
					ownerFacetById.set(ownerId, {
						id: ownerId,
						name: ownerId,
						totalCount: 0
					});
				}

				ownerFacetById.get(ownerId).totalCount += 1;
			}
		}

		if (objectPassesOwner(objectRow) && objectPassesSearch(objectRow) && objectPassesRelation(objectRow, { eventTypes: [] })) {
			const relationTypesForObject = new Set(
				relations
					.filter((relation) =>
						relationMatchesFilters(relation, {
							eventTypes: [],
							eventDateFrom,
							eventDateTo,
							actorIds: actorIdFilters,
							actorRoles: actorRoleFilters,
							searchRows
						})
					)
					.map((relation) => String(relation.eventType ?? '').trim())
					.filter(Boolean)
			);

			for (const eventType of relationTypesForObject) {
				eventTypeFacetCounts[eventType] = (eventTypeFacetCounts[eventType] ?? 0) + 1;
			}
		}

		if (!objectPassesOwner(objectRow) || !objectPassesSearch(objectRow) || !objectPassesRelation(objectRow, { actorIds: [], actorRoles: [] })) {
			continue;
		}

		const actorCountsForObject = new Map();
		for (const relation of relations) {
			if (
				!relationMatchesFilters(relation, {
					eventTypes: eventTypeFilters,
					eventDateFrom,
					eventDateTo,
					actorIds: [],
					actorRoles: [],
					searchRows
				})
			) {
				continue;
			}

			for (const role of OBJECT_EVENT_ACTOR_ROLES) {
				for (const actorId of getRoleActorIds(relation, role)) {
					if (!actorFacetById.has(actorId)) {
						actorFacetById.set(actorId, {
							id: actorId,
							name: actorId,
							totalCount: 0,
							roleCounts: Object.fromEntries(OBJECT_EVENT_ACTOR_ROLES.map((entry) => [entry.key, 0]))
						});
					}

					if (!actorCountsForObject.has(actorId)) {
						actorCountsForObject.set(
							actorId,
							Object.fromEntries(OBJECT_EVENT_ACTOR_ROLES.map((entry) => [entry.key, false]))
						);
					}

					actorCountsForObject.get(actorId)[role.key] = true;
				}
			}
		}

		for (const [actorId, roleMap] of actorCountsForObject.entries()) {
			const actorFacet = actorFacetById.get(actorId);
			if (!actorFacet) {
				continue;
			}

			actorFacet.totalCount += 1;
			for (const role of OBJECT_EVENT_ACTOR_ROLES) {
				if (roleMap[role.key]) {
					actorFacet.roleCounts[role.key] += 1;
				}
			}
		}
	}

	const actorFacetItems = Array.from(actorFacetById.values())
		.filter((facet) => facet.totalCount > 0)
		.sort((left, right) => {
			if (right.totalCount !== left.totalCount) {
				return right.totalCount - left.totalCount;
			}

			return String(left.name ?? '').localeCompare(String(right.name ?? ''));
		});
	const ownerFacetItems = Array.from(ownerFacetById.values()).sort((left, right) => {
		if (right.totalCount !== left.totalCount) {
			return right.totalCount - left.totalCount;
		}

		return String(left.name ?? '').localeCompare(String(right.name ?? ''));
	});

	return {
		ownerFacetItems,
		eventTypeFacetCounts,
		actorFacetItems
	};
}

export async function getProjectById(id) {
	return getRecordById('projects', id);
}

export async function getEntityOptions(entity, projectId, options = {}) {
	const db = await getDb();
	const table = getTable(entity);
	const conditions = [];

	if (ENTITY_CONFIG[entity]?.projectScoped) {
		conditions.push(eq(table.projectId, projectId));
	}

	// When object filters are active, scope object options to matching objects
	if (entity === 'objects' && options.objectFilters) {
		const { objectIdFilters, ownerIdFilters, eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters } = options.objectFilters;

		if (objectIdFilters.length > 0) conditions.push(inArray(objects.id, objectIdFilters));
		if (ownerIdFilters.length > 0) conditions.push(inArray(objects.ownerId, ownerIdFilters));

		const eventConds = buildEventFilterConditions(
			eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters
		);
		if (eventConds.length > 0) {
			conditions.push(sql`EXISTS (
				SELECT 1
				FROM ${objectEvents}
				INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
				WHERE ${objectEvents.objectId} = ${objects.id}
					AND ${objectEvents.projectId} = ${projectId}
					AND ${and(...eventConds)}
			)`);
		}
	}

	const rows = await db.select().from(table).where(and(...conditions));
	const labelField = ENTITY_CONFIG[entity].titleField;

	return rows.map((row) => ({
		value: row.id,
		label: entity === 'events' ? String(row[labelField] ?? '').trim() || 'untitled' : row[labelField] || row.id
	}));
}

export async function getProjectContextOptions(projectId, options = {}) {
	if (!projectId) {
		return {
			objects: [],
			events: [],
			actors: [],
			references: []
		};
	}

	if (options.entityOptions) {
		return {
			objects: options.entityOptions.objects ?? [],
			events: options.entityOptions.events ?? [],
			actors: options.entityOptions.actors ?? [],
			references: options.entityOptions.references ?? []
		};
	}

	const [objectOptions, eventOptions, actorOptions, referenceOptions] = await Promise.all([
		getEntityOptions('objects', projectId, { objectFilters: options.objectFilters }),
		getEntityOptions('events', projectId),
		getEntityOptions('actors', projectId),
		getEntityOptions('references', projectId)
	]);

	return {
		objects: objectOptions,
		events: eventOptions,
		actors: actorOptions,
		references: referenceOptions
	};
}

export async function getRelatedRecords(entity, id, projectId) {
	const db = await getDb();

	if (entity === 'projects') {
		const counts = {};
		for (const scopedEntity of getScopedEntities()) {
			counts[scopedEntity] = await countRecords(scopedEntity, id);
		}
		return { counts };
	}

	const relationRows = await getEnrichedObjectEventRows(projectId);

	if (entity === 'objects') {
		return relationRows.filter((row) => row.objectId === id).sort(compareObjectEventSortOrder);
	}

	if (entity === 'actors') {
		return relationRows.filter((row) => row.actorIds.includes(id));
	}

	if (entity === 'events') {
		return relationRows.filter((row) => row.eventId === id);
	}

	if (entity === 'references') {
		return relationRows.filter((row) => row.referenceIds.includes(id));
	}

	if (entity === 'object-events') {
		return relationRows.find((row) => row.id === id) ?? null;
	}

	return [];
}

export async function getNextObjectEventSortOrder(projectId, objectId) {
	const db = await getDb();
	const [result] = await db
		.select({ maxSortOrder: sql`coalesce(max(${objectEvents.sortOrder}), -1)` })
		.from(objectEvents)
		.where(and(eq(objectEvents.projectId, projectId), eq(objectEvents.objectId, objectId)));

	return Number(result?.maxSortOrder ?? -1) + 1;
}

export async function getProjectSelection(projectId) {
	if (!projectId) {
		return null;
	}

	return getProjectById(projectId);
}

export async function searchProjectAssets(projectId) {
	const db = await getDb();
	const [objectAssetRows, referenceAssetRows] = await Promise.all([
		db
			.select({ id: objects.id, title: objects.title, media: objects.media, kind: sql`'object'` })
			.from(objects)
			.where(eq(objects.projectId, projectId)),
		db
			.select({
				id: references.id,
				title: references.title,
				media: references.media,
				kind: sql`'reference'`
			})
			.from(references)
			.where(eq(references.projectId, projectId))
	]);

	return [...objectAssetRows, ...referenceAssetRows];
}
export async function updateRecord(entity, id, values) {
	const db = await getDb();
	const table = getTable(entity);
	const [record] = await db
		.update(table)
		.set(withEventDateFilterColumns(entity, values))
		.where(eq(table.id, id))
		.returning();
	return record;
}

export async function deleteRecord(entity, id) {
	const db = await getDb();
	const table = getTable(entity);
	await db.delete(table).where(eq(table.id, id));
}
