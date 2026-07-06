import { and, asc, count, desc, eq, sql } from 'drizzle-orm';

import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';
import { toEventDateFilterColumns } from '$lib/utils/edtf.js';

import { getDb } from '../client.js';
import { actors, events, objectEvents, objects, projects, references } from '../schema.js';
import { normalizeStringArray } from '$lib/utils/payload.js';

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

export function getTable(entity) {
	const table = tables[entity];
	if (!table) throw new Error(`Unknown entity: ${entity}`);
	return table;
}

function getScopeFilter(entity, projectId) {
	if (!ENTITY_CONFIG[entity]?.projectScoped) return undefined;
	if (!projectId) throw new Error(`A project is required for ${entity}`);
	return eq(getTable(entity).projectId, projectId);
}

export function normalizePaginationOptions(options = {}) {
	const pageSize = Number.parseInt(String(options.pageSize ?? ''), 10);
	const page = Number.parseInt(String(options.page ?? ''), 10);
	if (!Number.isFinite(pageSize) || pageSize <= 0) return null;
	const normalizedPage = Number.isFinite(page) && page > 0 ? page : 1;
	return { page: normalizedPage, pageSize, offset: (normalizedPage - 1) * pageSize };
}

function normalizeSearchValue(value) {
	return String(value ?? '').trim();
}

function buildPrefixTsQuery(value) {
	const normalizedValue = normalizeSearchValue(value);
	const tokens = normalizedValue.match(/[\p{L}\p{N}]+/gu) ?? [];
	if (!tokens.length) return '';
	return tokens.map((token) => `${token}:*`).join(' & ');
}

function getSearchableColumns(entity, table) {
	const config = ENTITY_CONFIG[entity];
	if (!config) return [];
	return config.fields
		.filter((field) => SEARCHABLE_FIELD_TYPES.has(field.type))
		.map((field) => table[field.name])
		.filter(Boolean);
}

function buildSearchDocument(entity, table) {
	const searchableColumns = getSearchableColumns(entity, table);
	if (!searchableColumns.length) return null;
	return searchableColumns.reduce(
		(document, column) => sql`${document} || ' ' || coalesce(cast(${column} as text), '')`,
		sql`''`
	);
}

function getTextSearchParts(entity, table, options = {}) {
	const tsQuery = buildPrefixTsQuery(options.search);
	if (!tsQuery) return null;
	const document = buildSearchDocument(entity, table);
	if (!document) return null;
	const vector = sql`to_tsvector(${FULL_TEXT_SEARCH_CONFIG}, ${document})`;
	const query = sql`to_tsquery(${FULL_TEXT_SEARCH_CONFIG}, ${tsQuery})`;
	return {
		search: normalizeSearchValue(options.search),
		condition: sql`${vector} @@ ${query}`,
		rank: sql`ts_rank_cd(${vector}, ${query})`
	};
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
			if (!eventObjectSets.has(row.eventId)) eventObjectSets.set(row.eventId, new Set());
			eventObjectSets.get(row.eventId).add(row.objectId);
		}
		const actorIds = new Set([
			...normalizeStringArray(row.sourceActorIds),
			...normalizeStringArray(row.targetActorIds),
			...normalizeStringArray(row.intermediateActorIds)
		]);
		for (const actorId of actorIds) {
			if (!actorEventSets.has(actorId)) actorEventSets.set(actorId, new Set());
			if (row.eventId) actorEventSets.get(actorId).add(row.eventId);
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

export async function addRelationCountsToRecords(entity, projectId, rows) {
	if (!projectId || !rows.length || !['objects', 'events', 'actors'].includes(entity)) return rows;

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
		return rows.map((row) => ({ ...row, linkedEventsCount: objectEventCounts.get(row.id) ?? 0 }));
	}
	if (entity === 'events') {
		return rows.map((row) => ({ ...row, linkedObjectsCount: eventObjectCounts.get(row.id) ?? 0 }));
	}
	return rows.map((row) => ({ ...row, linkedEventsCount: actorEventCounts.get(row.id) ?? 0 }));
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
	if (pagination) orderedQuery = orderedQuery.limit(pagination.pageSize).offset(pagination.offset);
	const rows = await orderedQuery;
	if (options.includeRelationCounts) return addRelationCountsToRecords(entity, projectId, rows);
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
	if (ENTITY_CONFIG[entity]?.projectScoped) filters.push(getScopeFilter(entity, projectId));
	const [record] = await db.select().from(table).where(and(...filters)).limit(1);
	return record ?? null;
}

function withEventDateFilterColumns(entity, values) {
	if (entity !== 'events' || !values || !('dateEdtf' in values)) return values;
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

export async function updateRecord(entity, id, values) {
	const db = await getDb();
	const table = getTable(entity);
	const [record] = await db.update(table).set(withEventDateFilterColumns(entity, values)).where(eq(table.id, id)).returning();
	return record;
}

export async function deleteRecord(entity, id) {
	const db = await getDb();
	const table = getTable(entity);
	await db.delete(table).where(eq(table.id, id));
}

export async function getDashboardSummary(projectId) {
	const scopedEntities = getScopedEntities();
	const counts = {};
	counts.projects = await countRecords('projects');
	if (projectId) {
		for (const entity of scopedEntities) counts[entity] = await countRecords(entity, projectId);
	}
	return counts;
}

export async function getRecentItemsPerEntity(projectId, limit = 5) {
	const scopedEntities = getScopedEntities();
	const results = await Promise.all(scopedEntities.map((entity) => listRecentRecords(entity, projectId, limit)));
	return Object.fromEntries(scopedEntities.map((entity, i) => [entity, results[i]]));
}

export async function getNextObjectEventSortOrder(projectId, objectId) {
	const db = await getDb();
	const [result] = await db
		.select({ maxSortOrder: sql`coalesce(max(${objectEvents.sortOrder}), -1)` })
		.from(objectEvents)
		.where(and(eq(objectEvents.projectId, projectId), eq(objectEvents.objectId, objectId)));
	return Number(result?.maxSortOrder ?? -1) + 1;
}
