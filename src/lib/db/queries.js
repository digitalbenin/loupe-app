import { and, asc, count, desc, eq, sql } from 'drizzle-orm';

import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';
import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';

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

function normalizeIdList(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	return value.filter(Boolean);
}

function buildLabelMap(rows, labelField) {
	return new Map(rows.map((row) => [row.id, row[labelField] || row.id]));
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
		eventTitle: maps.events.get(row.eventId) ?? row.eventId,
		objectId,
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

async function getEnrichedObjectEventRows(projectId) {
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
		events: buildLabelMap(eventRows, 'title'),
		actors: buildLabelMap(actorRows, 'name'),
		references: buildLabelMap(referenceRows, 'title'),
		referenceRows: buildRowMap(referenceRows)
	};

	return relationRows.map((row) => enrichRelationRow(row, maps));
}

export async function listRecords(entity, projectId, options = {}) {
	const db = await getDb();
	const table = getTable(entity);
	const scopeFilter = getScopeFilter(entity, projectId);
	const pagination = normalizePaginationOptions(options);

	const titleField = ENTITY_CONFIG[entity].titleField;
	const orderField = table[titleField] ?? table.updatedAt;
	const query = scopeFilter ? db.select().from(table).where(scopeFilter) : db.select().from(table);
	let orderedQuery = query.orderBy(asc(orderField));

	if (pagination) {
		orderedQuery = orderedQuery.limit(pagination.pageSize).offset(pagination.offset);
	}

	return orderedQuery;
}

export async function listRecentRecords(entity, projectId, limit = 5) {
	const db = await getDb();
	const table = getTable(entity);
	const scopeFilter = getScopeFilter(entity, projectId);
	const query = scopeFilter ? db.select().from(table).where(scopeFilter) : db.select().from(table);
	return query.orderBy(desc(table.updatedAt)).limit(limit);
}

export async function countRecords(entity, projectId) {
	const db = await getDb();
	const table = getTable(entity);
	const scopeFilter = getScopeFilter(entity, projectId);
	const query = scopeFilter
		? db.select({ count: count() }).from(table).where(scopeFilter)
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

export async function createRecord(entity, values) {
	const db = await getDb();
	const table = getTable(entity);
	const [record] = await db.insert(table).values(values).returning();
	return record;
}

export async function createRecords(entity, values) {
	const db = await getDb();
	const table = getTable(entity);
	return db.insert(table).values(values).returning();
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

export async function getProjectById(id) {
	return getRecordById('projects', id);
}

export async function getEntityOptions(entity, projectId) {
	const rows = await listRecords(entity, projectId);
	const labelField = ENTITY_CONFIG[entity].titleField;

	return rows.map((row) => ({
		value: row.id,
		label: row[labelField] || row.id
	}));
}

export async function getProjectContextOptions(projectId) {
	if (!projectId) {
		return {
			objects: [],
			events: [],
			actors: [],
			references: []
		};
	}

	const [objectOptions, eventOptions, actorOptions, referenceOptions] = await Promise.all([
		getEntityOptions('objects', projectId),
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
		return relationRows.filter((row) => row.objectId === id);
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
	const [record] = await db.update(table).set(values).where(eq(table.id, id)).returning();
	return record;
}

export async function deleteRecord(entity, id) {
	const db = await getDb();
	const table = getTable(entity);
	await db.delete(table).where(eq(table.id, id));
}
