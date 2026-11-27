import { and, asc, countDistinct, desc, eq, inArray, sql } from 'drizzle-orm';

import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';
import { EVENT_TYPE_VALUES } from '$lib/config/event-types.js';
import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
import {
	normalizeObjectEventActorRoleFilters,
	parseObjectEventActorRoleFilter
} from '$lib/utils/object-event-actor-filters.js';

import { compareObjectEventsChronologically } from '$lib/utils/object-event-chronology.js';

import { getDb } from '../client.js';
import { actors, events, objectEvents, objects, projects, references } from '../schema.js';
import {
	toFilterDate,
	normalizeStringArray,
	normalizeSearchRows,
	buildTextSearchColumnConditions,
	buildEventFilterConditions
} from './filter-criteria.js';
import { listRecords, countRecords, getRecordById, getTable, normalizePaginationOptions } from './records.js';

// ---------------------------------------------------------------------------
// Enrichment helpers
// ---------------------------------------------------------------------------

function buildLabelMap(rows, labelField, fallbackLabel = (row) => row.id) {
	return new Map(
		rows.map((row) => {
			const label = String(row[labelField] ?? '').trim() || fallbackLabel(row);
			return [row.id, label];
		})
	);
}

function buildRowMap(rows) {
	return new Map(rows.map((row) => [row.id, row]));
}

function buildActorGroups(row, maps) {
	return OBJECT_EVENT_ACTOR_ROLES.map((role) => {
		const actorIds = normalizeStringArray(row[role.idsField]);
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
				actorMap.set(actor.id, { id: actor.id, name: actor.name, roles: [actorGroup.key], roleLabels: [actorGroup.label] });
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
	const object = objectId ? { id: objectId, title: maps.objects.get(objectId) ?? objectId, media: objectRow?.media ?? [] } : null;
	const referenceIds = normalizeStringArray(row.referenceIds);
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
				link: referenceRow?.link ?? '',
				description: referenceRow?.description ?? '',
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
	if (leftOrder !== rightOrder) return leftOrder - rightOrder;
	const leftCreatedAt = String(left?.createdAt ?? '');
	const rightCreatedAt = String(right?.createdAt ?? '');
	if (leftCreatedAt !== rightCreatedAt) return leftCreatedAt.localeCompare(rightCreatedAt);
	return String(left?.id ?? '').localeCompare(String(right?.id ?? ''));
}

// ---------------------------------------------------------------------------
// Column selector shared across paginated and non-paginated queries
// ---------------------------------------------------------------------------

function selectProjectObjectEventColumns(table) {
	return {
		objId: table.id,
		objTitle: table.title,
		objInventoryNumber: table.inventoryNumber,
		objOwnerId: table.ownerId,
		objMedia: table.media,
		objMetadata: table.metadata,
		objLink: table.link,
		objImportMedia: table.importMedia,
		objCreatedAt: table.createdAt,
		objUpdatedAt: table.updatedAt,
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
	};
}

// ---------------------------------------------------------------------------
// Paginated query (project home page)
// ---------------------------------------------------------------------------

export async function queryProjectObjectsWithEventsPage(projectId, options = {}) {
	const objectIdFilters = normalizeStringArray(options.objectIds);
	const ownerIdFilters = normalizeStringArray(options.ownerIds);
	const eventTypeFilters = normalizeStringArray(options.eventTypes);
	const actorIdFilters = normalizeStringArray(options.actorIds);
	const actorRoleFilters = normalizeObjectEventActorRoleFilters(options.actorRoles);
	const eventDateFrom = toFilterDate(options.eventDateFrom);
	const eventDateTo = toFilterDate(options.eventDateTo);
	const actorAndMode = Boolean(options.actorAndMode);
	const searchRows = normalizeSearchRows(options.searchFields ?? options.searchField, options.searchTerms ?? options.searchTerm);

	const pagination = normalizePaginationOptions(options);
	const pageSize = pagination?.pageSize ?? 100;
	const page = pagination?.page ?? 1;
	const offset = pagination?.offset ?? 0;

	const db = await getDb();

	const textConds = buildTextSearchColumnConditions(searchRows, projectId);

	// ---- Object-level filter conditions ----
	const objConds = [eq(objects.projectId, projectId)];
	if (objectIdFilters.length > 0) objConds.push(inArray(objects.id, objectIdFilters));
	if (ownerIdFilters.length > 0) objConds.push(inArray(objects.ownerId, ownerIdFilters));
	if (textConds.objectConds.length > 0) objConds.push(sql`(${sql.join(textConds.objectConds, sql` OR `)})`);
	if (textConds.allScopeConds.length > 0) objConds.push(sql`(${sql.join(textConds.allScopeConds, sql` OR `)})`);

	// ---- Event-level filter conditions (structured + event-scoped text) ----
	const structuredEventConds = buildEventFilterConditions(eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters, actorAndMode);
	const hasStructuredOrEventFilters = structuredEventConds.length > 0 || textConds.eventConds.length > 0;
	const allEventConds = [...structuredEventConds];
	if (textConds.eventConds.length > 0) allEventConds.push(sql`(${sql.join(textConds.eventConds, sql` OR `)})`);

	const mainQueryEventConds = [...structuredEventConds];
	if (textConds.eventConds.length > 0) mainQueryEventConds.push(sql`(${sql.join(textConds.eventConds, sql` OR `)})`);

	// ---- CTE: paginated matching objects ----
	const cteConds = [...objConds];
	{
		cteConds.push(sql`EXISTS (
			SELECT 1 FROM ${objectEvents}
			INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
			WHERE ${objectEvents.objectId} = ${objects.id}
				AND ${objectEvents.projectId} = ${projectId}
				${hasStructuredOrEventFilters ? sql`AND ${and(...allEventConds)}` : sql``}
		)`);
	}

	const matchingObjectsCte = db.$with('matching_objects').as(
		db.select().from(objects).where(and(...cteConds)).orderBy(asc(objects.title), asc(objects.id)).limit(pageSize).offset(offset)
	);

	// ---- Main query ----
	const rows = await db.with(matchingObjectsCte)
		.select(selectProjectObjectEventColumns(matchingObjectsCte))
		.from(matchingObjectsCte)
		.innerJoin(objectEvents, eq(objectEvents.objectId, matchingObjectsCte.id))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(eq(objectEvents.projectId, projectId), eq(events.projectId, projectId), ...mainQueryEventConds))
		.orderBy(asc(matchingObjectsCte.title), asc(objectEvents.sortOrder));

	// ---- Count query ----
	const countConds = [...objConds];
	{
		countConds.push(sql`EXISTS (
			SELECT 1 FROM ${objectEvents}
			INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
			WHERE ${objectEvents.objectId} = ${objects.id}
				AND ${objectEvents.projectId} = ${projectId}
				${hasStructuredOrEventFilters ? sql`AND ${and(...allEventConds)}` : sql``}
		)`);
	}
	const [countResult] = await db.select({ count: countDistinct(objects.id) }).from(objects).where(and(...countConds));
	const totalCount = Number(countResult?.count ?? 0);
	const [eventCountResult] = await db.select({ count: countDistinct(events.id) })
		.from(objects)
		.innerJoin(objectEvents, eq(objectEvents.objectId, objects.id))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(...objConds, eq(objectEvents.projectId, projectId), eq(events.projectId, projectId), ...mainQueryEventConds));
	const totalEventCount = Number(eventCountResult?.count ?? 0);

	const { resultObjects } = await enrichObjectsWithEvents(rows, projectId, compareObjectEventsChronologically);

	const hasMore = (offset + pageSize) < totalCount;
	return { items: resultObjects, totalCount, totalEventCount, page, pageSize, hasMore };
}

// ---------------------------------------------------------------------------
// Non-paginated query (export)
// ---------------------------------------------------------------------------

export async function queryProjectObjectsWithEvents(projectId, options = {}) {
	const objectIdFilters = normalizeStringArray(options.objectIds);
	const ownerIdFilters = normalizeStringArray(options.ownerIds);
	const eventTypeFilters = normalizeStringArray(options.eventTypes);
	const actorIdFilters = normalizeStringArray(options.actorIds);
	const actorRoleFilters = normalizeObjectEventActorRoleFilters(options.actorRoles);
	const eventDateFrom = toFilterDate(options.eventDateFrom);
	const eventDateTo = toFilterDate(options.eventDateTo);
	const actorAndMode = Boolean(options.actorAndMode);
	const searchRows = normalizeSearchRows(options.searchFields ?? options.searchField, options.searchTerms ?? options.searchTerm);

	const db = await getDb();

	const textConds = buildTextSearchColumnConditions(searchRows, projectId);

	const objConds = [eq(objects.projectId, projectId)];
	if (objectIdFilters.length > 0) objConds.push(inArray(objects.id, objectIdFilters));
	if (ownerIdFilters.length > 0) objConds.push(inArray(objects.ownerId, ownerIdFilters));
	if (textConds.objectConds.length > 0) objConds.push(sql`(${sql.join(textConds.objectConds, sql` OR `)})`);
	if (textConds.allScopeConds.length > 0) objConds.push(sql`(${sql.join(textConds.allScopeConds, sql` OR `)})`);

	const structuredEventConds = buildEventFilterConditions(eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters, actorAndMode);
	const hasStructuredOrEventFilters = structuredEventConds.length > 0 || textConds.eventConds.length > 0;
	const allEventConds = [...structuredEventConds];
	if (textConds.eventConds.length > 0) allEventConds.push(sql`(${sql.join(textConds.eventConds, sql` OR `)})`);

	const whereConds = [...objConds];
	if (hasStructuredOrEventFilters) {
		whereConds.push(sql`EXISTS (
			SELECT 1 FROM ${objectEvents}
			INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
			WHERE ${objectEvents.objectId} = ${objects.id}
				AND ${objectEvents.projectId} = ${projectId}
				AND ${and(...allEventConds)}
		)`);
	}

	const objectRows = await db.select().from(objects).where(and(...whereConds)).orderBy(asc(objects.title), asc(objects.id));
	if (objectRows.length === 0) return [];

	const matchingIds = objectRows.map(r => r.id);
	const mainQueryEventConds = [...structuredEventConds];
	if (textConds.eventConds.length > 0) mainQueryEventConds.push(sql`(${sql.join(textConds.eventConds, sql` OR `)})`);

	const rows = await db.select(selectProjectObjectEventColumns(objects))
		.from(objects)
		.innerJoin(objectEvents, eq(objectEvents.objectId, objects.id))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(inArray(objects.id, matchingIds), eq(objectEvents.projectId, projectId), eq(events.projectId, projectId), ...mainQueryEventConds))
		.orderBy(asc(objects.title), asc(objectEvents.sortOrder));

	const { resultObjects } = await enrichObjectsWithEvents(rows, projectId);
	return resultObjects;
}

// ---------------------------------------------------------------------------
// Shared enrichment: raw SQL rows → enriched objects with resolved names
// ---------------------------------------------------------------------------

async function enrichObjectsWithEvents(rows, projectId, compareEvents = compareObjectEventSortOrder) {
	const db = await getDb();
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
			sourceActorIds: normalizeStringArray(row.oeSourceActorIds),
			targetActorIds: normalizeStringArray(row.oeTargetActorIds),
			intermediateActorIds: normalizeStringArray(row.oeIntermediateActorIds),
			referenceIds: normalizeStringArray(row.oeReferenceIds)
		});
	}

	const referencedRefIds = new Set();
	for (const row of rows) {
		for (const refId of normalizeStringArray(row.oeReferenceIds)) {
			referencedRefIds.add(refId);
		}
	}

	const actorRows = await db.select({ id: actors.id, name: actors.name }).from(actors).where(eq(actors.projectId, projectId));
	const actorNameMap = new Map(actorRows.map(a => [a.id, a.name]));

	const refTitleMap = new Map();
	const refMediaMap = new Map();
	const refLinkMap = new Map();
	if (referencedRefIds.size > 0) {
		const refRows = await db.select({ id: references.id, title: references.title, media: references.media, link: references.link })
			.from(references)
			.where(and(eq(references.projectId, projectId), inArray(references.id, [...referencedRefIds])));
		for (const r of refRows) {
			refTitleMap.set(r.id, r.title);
			refMediaMap.set(r.id, r.media);
			refLinkMap.set(r.id, r.link);
		}
	}

	const resultObjects = [];
	for (const [id, obj] of objectRowMap) {
		obj.ownerName = actorNameMap.get(obj.ownerId) || null;
		const linkedEvents = linkedEventsByObjectId.get(id) ?? [];
		for (const ev of linkedEvents) {
			const actorGroups = OBJECT_EVENT_ACTOR_ROLES.map(role => {
				const ids = ev[role.idsField] ?? [];
				return { key: role.key, label: role.label, idsField: role.idsField, actorsField: role.actorsField, actorIds: ids, actors: ids.map(aid => ({ id: aid, name: actorNameMap.get(aid) ?? aid })) };
			});
			const combinedActors = buildCombinedActors(actorGroups);
			ev.actorGroups = actorGroups;
			ev.actorIds = combinedActors.map(a => a.id);
			ev.actors = combinedActors;
			ev.sourceActors = actorGroups.find(g => g.key === 'source')?.actors ?? [];
			ev.targetActors = actorGroups.find(g => g.key === 'target')?.actors ?? [];
			ev.intermediateActors = actorGroups.find(g => g.key === 'intermediate')?.actors ?? [];
			ev.object = { id, title: obj.title, media: obj.media, ownerName: obj.ownerName };
			ev.objects = [ev.object];
			ev.references = (ev.referenceIds ?? []).map(rid => ({ id: rid, title: refTitleMap.get(rid) ?? rid, link: refLinkMap.get(rid) ?? '', media: refMediaMap.get(rid) ?? [] }));
		}
		linkedEvents.sort(compareEvents);
		resultObjects.push({ ...obj, linkedEvents });
	}

	return { resultObjects };
}

// ---------------------------------------------------------------------------
// Facets
// ---------------------------------------------------------------------------

export async function queryProjectObjectFilterFacets(projectId, options = {}) {
	const objectIdFilters = normalizeStringArray(options.objectIds);
	const ownerIdFilters = normalizeStringArray(options.ownerIds);
	const eventTypeFilters = normalizeStringArray(options.eventTypes);
	const actorIdFilters = normalizeStringArray(options.actorIds);
	const actorRoleFilters = normalizeObjectEventActorRoleFilters(options.actorRoles);
	const eventDateFrom = toFilterDate(options.eventDateFrom);
	const eventDateTo = toFilterDate(options.eventDateTo);
	const actorAndMode = Boolean(options.actorAndMode);
	const searchRows = normalizeSearchRows(options.searchFields ?? options.searchField, options.searchTerms ?? options.searchTerm);

	const db = await getDb();
	const textSearchConds = buildTextSearchColumnConditions(searchRows, projectId);

	function buildBaseConditions(exclude = {}) {
		const conditions = [eq(objectEvents.projectId, projectId)];

		if (objectIdFilters.length > 0) conditions.push(inArray(objects.id, objectIdFilters));
		if (ownerIdFilters.length > 0 && !exclude.owner) conditions.push(inArray(objects.ownerId, ownerIdFilters));
		if (eventTypeFilters.length > 0 && !exclude.eventType) conditions.push(inArray(events.type, eventTypeFilters));
		if (eventDateFrom) conditions.push(sql`${events.dateFilterEnd} >= ${eventDateFrom}`);
		if (eventDateTo) conditions.push(sql`${events.dateFilterStart} <= ${eventDateTo}`);

		if (!exclude.actor) {
			const perActorSql = new Map();
			for (const actorId of actorIdFilters) {
				if (!perActorSql.has(actorId)) perActorSql.set(actorId, []);
				const conds = perActorSql.get(actorId);
				conds.push(sql`${objectEvents.sourceActorIds} ? ${actorId}`);
				conds.push(sql`${objectEvents.targetActorIds} ? ${actorId}`);
				conds.push(sql`${objectEvents.intermediateActorIds} ? ${actorId}`);
			}
			for (const fv of actorRoleFilters) {
				const parsed = parseObjectEventActorRoleFilter(fv);
				if (!parsed) continue;
				if (!perActorSql.has(parsed.actorId)) perActorSql.set(parsed.actorId, []);
				const conds = perActorSql.get(parsed.actorId);
				const col = parsed.roleKey === 'source' ? objectEvents.sourceActorIds : parsed.roleKey === 'target' ? objectEvents.targetActorIds : objectEvents.intermediateActorIds;
				conds.push(sql`${col} ? ${parsed.actorId}`);
			}
			if (perActorSql.size > 0) {
				const orGroups = [];
				for (const [, conds] of perActorSql) {
					orGroups.push(sql`(${sql.join(conds, sql` OR `)})`);
				}
				if (actorAndMode) {
					conditions.push(sql`(${sql.join(orGroups, sql` AND `)})`);
				} else {
					conditions.push(sql`(${sql.join(orGroups, sql` OR `)})`);
				}
			}
		}

		if (textSearchConds.objectConds.length > 0) conditions.push(sql`(${sql.join(textSearchConds.objectConds, sql` OR `)})`);
		if (textSearchConds.eventConds.length > 0) conditions.push(sql`(${sql.join(textSearchConds.eventConds, sql` OR `)})`);
		if (textSearchConds.allScopeConds.length > 0) conditions.push(sql`(${sql.join(textSearchConds.allScopeConds, sql` OR `)})`);

		return conditions;
	}

	// ---- Event type facet ----
	const eventTypeRows = await db
		.select({ type: events.type, count: countDistinct(objects.id) })
		.from(objects)
		.innerJoin(objectEvents, eq(objectEvents.objectId, objects.id))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(...buildBaseConditions({ eventType: true })))
		.groupBy(events.type);

	const eventTypeFacetCounts = Object.fromEntries(EVENT_TYPE_VALUES.map(t => [t, 0]));
	for (const row of eventTypeRows) eventTypeFacetCounts[row.type] = Number(row.count);

	// ---- Owner facet ----
	const hasEventOrActorFilters = eventTypeFilters.length > 0 || !!eventDateFrom || !!eventDateTo
		|| actorIdFilters.length > 0 || actorRoleFilters.length > 0
		|| textSearchConds.eventConds.length > 0 || textSearchConds.allScopeConds.length > 0;

	let ownerQuery = db
		.select({ ownerId: objects.ownerId, ownerName: actors.name, count: countDistinct(objects.id) })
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
		if (textSearchConds.objectConds.length > 0) ownerObjConds.push(sql`(${sql.join(textSearchConds.objectConds, sql` OR `)})`);
		ownerQuery = ownerQuery.where(and(...ownerObjConds));
	}

	const ownerRows = await ownerQuery.groupBy(objects.ownerId, actors.name);

	// Ensure selected owners with 0 count are included in facet results
	const selectedOwnerIds = normalizeStringArray(options.ownerIds);
	const existingOwnerIds = new Set(ownerRows.map(r => r.ownerId).filter(Boolean));
	const missingOwnerIds = selectedOwnerIds.filter(id => !existingOwnerIds.has(id));
	if (missingOwnerIds.length > 0) {
		const missingOwnerNameRows = await db.select({ id: actors.id, name: actors.name })
			.from(actors)
			.where(and(eq(actors.projectId, projectId), inArray(actors.id, missingOwnerIds)));
		const missingOwnerNameMap = new Map(missingOwnerNameRows.map(r => [r.id, r.name]));
		for (const id of missingOwnerIds) {
			ownerRows.push({ ownerId: id, ownerName: missingOwnerNameMap.get(id) ?? id, count: 0 });
		}
	}

	const ownerFacetItems = ownerRows
		.filter(row => row.ownerId)
		.map(row => ({ id: row.ownerId, name: row.ownerName ?? row.ownerId, totalCount: Number(row.count) }))
		.sort((a, b) => b.totalCount !== a.totalCount ? b.totalCount - a.totalCount : String(a.name).localeCompare(String(b.name)));

	// ---- Actor facet ----
	const actorRows = await db
		.select({ objectId: objectEvents.objectId, sourceActorIds: objectEvents.sourceActorIds, targetActorIds: objectEvents.targetActorIds, intermediateActorIds: objectEvents.intermediateActorIds })
		.from(objectEvents)
		.innerJoin(objects, eq(objects.id, objectEvents.objectId))
		.innerJoin(events, eq(events.id, objectEvents.eventId))
		.where(and(...buildBaseConditions(actorAndMode ? {} : { actor: true })));

	const actorNameRows = await db.select({ id: actors.id, name: actors.name }).from(actors).where(eq(actors.projectId, projectId));
	const actorNameMap = new Map(actorNameRows.map(a => [a.id, a.name]));

	const actorFacetMap = new Map();
	for (const row of actorRows) {
		for (const role of OBJECT_EVENT_ACTOR_ROLES) {
			for (const actorId of normalizeStringArray(row[role.idsField])) {
				if (!actorFacetMap.has(actorId)) {
					actorFacetMap.set(actorId, { id: actorId, name: actorNameMap.get(actorId) ?? actorId, totalCount: 0, roleCounts: Object.fromEntries(OBJECT_EVENT_ACTOR_ROLES.map(r => [r.key, 0])), _objectRoles: new Set() });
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

	// Ensure selected actors with 0 count are included in facet results
	for (const actorId of actorIdFilters) {
		if (!actorFacetMap.has(actorId)) {
			actorFacetMap.set(actorId, {
				id: actorId,
				name: actorNameMap.get(actorId) ?? actorId,
				totalCount: 0,
				roleCounts: Object.fromEntries(OBJECT_EVENT_ACTOR_ROLES.map(r => [r.key, 0]))
			});
		}
	}
	for (const fv of actorRoleFilters) {
		const parsed = parseObjectEventActorRoleFilter(fv);
		if (!parsed) continue;
		if (!actorFacetMap.has(parsed.actorId)) {
			actorFacetMap.set(parsed.actorId, {
				id: parsed.actorId,
				name: actorNameMap.get(parsed.actorId) ?? parsed.actorId,
				totalCount: 0,
				roleCounts: Object.fromEntries(OBJECT_EVENT_ACTOR_ROLES.map(r => [r.key, 0]))
			});
		}
	}

	const selectedActorIds = new Set([
		...actorIdFilters,
		...actorRoleFilters.map(fv => {
			const parsed = parseObjectEventActorRoleFilter(fv);
			return parsed?.actorId;
		}).filter(Boolean)
	]);

	const actorFacetItems = Array.from(actorFacetMap.values())
		.filter(e => e.totalCount > 0 || selectedActorIds.has(e.id))
		.sort((a, b) => b.totalCount !== a.totalCount ? b.totalCount - a.totalCount : String(a.name).localeCompare(String(b.name)));

	return { ownerFacetItems, eventTypeFacetCounts, actorFacetItems };
}

// ---------------------------------------------------------------------------
// Entity options & context
// ---------------------------------------------------------------------------

export async function getProjectById(id) {
	return getRecordById('projects', id);
}

export async function getProjectSelection(projectId) {
	if (!projectId) return null;
	return getProjectById(projectId);
}

export async function getEntityOptions(entity, projectId, options = {}) {
	const db = await getDb();
	const table = getTable(entity);
	const conditions = [];

	if (ENTITY_CONFIG[entity]?.projectScoped) {
		conditions.push(eq(table.projectId, projectId));
	}

	if (entity === 'objects' && options.objectFilters) {
		const { objectIdFilters, ownerIdFilters, eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters, actorAndMode } = options.objectFilters;
		if (ownerIdFilters.length > 0) conditions.push(inArray(objects.ownerId, ownerIdFilters));

		const eventConds = buildEventFilterConditions(eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters, actorAndMode);
		if (eventConds.length > 0) {
			conditions.push(sql`EXISTS (
				SELECT 1 FROM ${objectEvents}
				INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
				WHERE ${objectEvents.objectId} = ${objects.id}
					AND ${objectEvents.projectId} = ${projectId}
					AND ${and(...eventConds)}
			)`);
		}
	}

	const labelField = ENTITY_CONFIG[entity]?.titleField;
	const selectColumns = { id: table.id };
	if (labelField && labelField !== 'id') {
		selectColumns[labelField] = table[labelField];
	}
	if (entity === 'objects') {
		selectColumns.inventoryNumber = table.inventoryNumber;
		selectColumns.media = table.media;
	}
	if (entity === 'events') {
		selectColumns.type = table.type;
		selectColumns.dateEdtf = table.dateEdtf;
	}
	const rows = await db.select(selectColumns).from(table).where(and(...conditions));
	return rows.map((row) => ({
		value: row.id,
		label: entity === 'events' ? String(row[labelField] ?? '').trim() || 'untitled' : row[labelField] || row.id,
		...(entity === 'objects' && {
			inventoryNumber: row.inventoryNumber,
			media: row.media
		}),
		...(entity === 'events' && {
			type: row.type,
			dateEdtf: row.dateEdtf
		})
	}));
}

export async function getProjectContextOptions(projectId, options = {}) {
	if (!projectId) return { objects: [], events: [], actors: [], references: [] };

	if (options.entityOptions) {
		return {
			objects: options.entityOptions.objects ?? [],
			events: options.entityOptions.events ?? [],
			actors: options.entityOptions.actors ?? [],
			references: options.entityOptions.references ?? []
		};
	}

	const entityList = options.entities ?? ['objects', 'events', 'actors', 'references'];
	const promises = [];
	const keys = [];

	if (entityList.includes('objects')) {
		promises.push(getEntityOptions('objects', projectId, { objectFilters: options.objectFilters }));
		keys.push('objects');
	}
	if (entityList.includes('events')) {
		promises.push(getEntityOptions('events', projectId));
		keys.push('events');
	}
	if (entityList.includes('actors')) {
		promises.push(getEntityOptions('actors', projectId));
		keys.push('actors');
	}
	if (entityList.includes('references')) {
		promises.push(getEntityOptions('references', projectId));
		keys.push('references');
	}

	const results = await Promise.all(promises);
	const result = { objects: [], events: [], actors: [], references: [] };
	for (let i = 0; i < keys.length; i++) {
		result[keys[i]] = results[i];
	}
	return result;
}

export async function getRelatedRecords(entity, id, projectId) {
	const db = await getDb();

	if (entity === 'projects') {
		const scopedEntities = getScopedEntities();
		const counts = await Promise.all(
			scopedEntities.map((e) => countRecords(e, id))
		);
		return Object.fromEntries(scopedEntities.map((e, i) => [e, counts[i]]));
	}

	// Fetch only the relation rows that match the entity + id.
	let relationRows;
	if (entity === 'objects') {
		relationRows = await db
			.select().from(objectEvents)
			.where(and(eq(objectEvents.projectId, projectId), eq(objectEvents.objectId, id)))
			.orderBy(asc(objectEvents.sortOrder));
	} else if (entity === 'events') {
		relationRows = await db
			.select().from(objectEvents)
			.where(and(eq(objectEvents.projectId, projectId), eq(objectEvents.eventId, id)))
			.orderBy(asc(objectEvents.sortOrder));
	} else if (entity === 'actors') {
		relationRows = await db
			.select().from(objectEvents)
			.where(and(
				eq(objectEvents.projectId, projectId),
				sql`(${objectEvents.sourceActorIds} ? ${id} OR ${objectEvents.targetActorIds} ? ${id} OR ${objectEvents.intermediateActorIds} ? ${id})`
			))
			.orderBy(asc(objectEvents.sortOrder));
	} else if (entity === 'references') {
		relationRows = await db
			.select().from(objectEvents)
			.where(and(
				eq(objectEvents.projectId, projectId),
				sql`${objectEvents.referenceIds} ? ${id}`
			))
			.orderBy(asc(objectEvents.sortOrder));
	} else if (entity === 'object-events') {
		const [row] = await db
			.select().from(objectEvents)
			.where(and(eq(objectEvents.projectId, projectId), eq(objectEvents.id, id)))
			.limit(1);
		relationRows = row ? [row] : [];
	} else {
		return [];
	}

	if (relationRows.length === 0) {
		return entity === 'object-events' ? null : [];
	}

	const enriched = await enrichLinkedRows(db, projectId, relationRows);
	if (entity === 'objects') return enriched.sort(compareObjectEventSortOrder);
	if (entity === 'object-events') return enriched[0] ?? null;
	return enriched;
}

async function enrichLinkedRows(db, projectId, relationRows) {
	// Collect only the IDs actually referenced by these relation rows.
	const objectIds = new Set();
	const eventIds = new Set();
	const actorIds = new Set();
	const referenceIds = new Set();

	for (const row of relationRows) {
		if (row.objectId) objectIds.add(row.objectId);
		if (row.eventId) eventIds.add(row.eventId);
		for (const actorId of normalizeStringArray(row.sourceActorIds)) actorIds.add(actorId);
		for (const actorId of normalizeStringArray(row.targetActorIds)) actorIds.add(actorId);
		for (const actorId of normalizeStringArray(row.intermediateActorIds)) actorIds.add(actorId);
		for (const refId of normalizeStringArray(row.referenceIds)) referenceIds.add(refId);
	}

	// Fetch only the related rows we need (minimal columns for enrichment).
	const [objectRows, eventRows, actorRows, referenceRows] = await Promise.all([
		objectIds.size > 0
			? db.select({ id: objects.id, title: objects.title, media: objects.media })
				.from(objects).where(and(eq(objects.projectId, projectId), inArray(objects.id, [...objectIds])))
			: Promise.resolve([]),
		eventIds.size > 0
			? db.select({
					id: events.id, title: events.title, type: events.type,
					dateEdtf: events.dateEdtf, dateFilterStart: events.dateFilterStart,
					dateFilterEnd: events.dateFilterEnd, locationStart: events.locationStart,
					locationEnd: events.locationEnd, description: events.description,
					notes: events.notes, price: events.price, currency: events.currency
				})
				.from(events).where(and(eq(events.projectId, projectId), inArray(events.id, [...eventIds])))
			: Promise.resolve([]),
		actorIds.size > 0
			? db.select({ id: actors.id, name: actors.name })
				.from(actors).where(and(eq(actors.projectId, projectId), inArray(actors.id, [...actorIds])))
			: Promise.resolve([]),
		referenceIds.size > 0
			? db.select({ id: references.id, title: references.title, link: references.link, description: references.description, media: references.media })
				.from(references).where(and(eq(references.projectId, projectId), inArray(references.id, [...referenceIds])))
			: Promise.resolve([])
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

export async function listProjectObjectReportIds(projectId) {
	const db = await getDb();
	const rows = await db
		.select({ id: objects.id })
		.from(objects)
		.where(eq(objects.projectId, projectId))
		.orderBy(asc(objects.title), asc(objects.id));
	return rows.map(({ id }) => id);
}

export async function getProjectObjectReportBatch(projectId, ids) {
	const db = await getDb();
	const [records, relationRows] = await Promise.all([
		db
			.select({
				record: {
					id: objects.id,
					title: objects.title,
					inventoryNumber: objects.inventoryNumber,
					link: objects.link,
					metadata: objects.metadata,
					media: objects.media
				},
				owner: { id: actors.id, name: actors.name }
			})
			.from(objects)
			.leftJoin(actors, and(eq(actors.id, objects.ownerId), eq(actors.projectId, projectId)))
			.where(and(eq(objects.projectId, projectId), inArray(objects.id, ids))),
		db
			.select()
			.from(objectEvents)
			.where(and(eq(objectEvents.projectId, projectId), inArray(objectEvents.objectId, ids)))
	]);

	const linkedEventsById = new Map();
	for (const event of await enrichLinkedRows(db, projectId, relationRows)) {
		const linkedEvents = linkedEventsById.get(event.objectId) ?? [];
		linkedEvents.push(event);
		linkedEventsById.set(event.objectId, linkedEvents);
	}
	const recordsById = new Map(records.map((row) => [row.record.id, row]));

	return ids.map((id) => {
		const row = recordsById.get(id);
		if (!row) throw new Error('An object was removed during export. Try generating the PDF again.');
		return {
			record: row.record,
			ownerName: row.owner?.name || row.owner?.id || '',
			linkedEvents: (linkedEventsById.get(id) ?? []).sort(compareObjectEventSortOrder)
		};
	});
}

export async function searchProjectAssets(projectId) {
	const db = await getDb();
	const [objectAssetRows, referenceAssetRows] = await Promise.all([
		db.select({ id: objects.id, title: objects.title, media: objects.media, kind: sql`'object'` }).from(objects).where(eq(objects.projectId, projectId)),
		db.select({ id: references.id, title: references.title, media: references.media, kind: sql`'reference'` }).from(references).where(eq(references.projectId, projectId))
	]);
	return [...objectAssetRows, ...referenceAssetRows];
}

export async function listProjectsWithCounts() {
	const db = await getDb();
	const allProjects = await db.select().from(projects).orderBy(asc(projects.title));
	if (!allProjects.length) return [];

	const projectIds = allProjects.map((p) => p.id);

	const [objectCountRows, eventCountRows] = await Promise.all([
		db
			.select({ projectId: objects.projectId, count: sql`count(*)` })
			.from(objects)
			.where(inArray(objects.projectId, projectIds))
			.groupBy(objects.projectId),
		db
			.select({ projectId: events.projectId, count: sql`count(*)` })
			.from(events)
			.where(inArray(events.projectId, projectIds))
			.groupBy(events.projectId)
	]);

	const objectCounts = new Map(objectCountRows.map((r) => [r.projectId, Number(r.count)]));
	const eventCounts = new Map(eventCountRows.map((r) => [r.projectId, Number(r.count)]));

	return allProjects.map((p) => ({
		...p,
		objectsCount: objectCounts.get(p.id) ?? 0,
		eventsCount: eventCounts.get(p.id) ?? 0
	}));
}
