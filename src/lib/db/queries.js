import { and, asc, count, desc, eq, sql } from 'drizzle-orm';

import { ENTITY_CONFIG, getScopedEntities } from '$lib/config/entities.js';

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

export async function listRecords(entity, projectId) {
	const db = await getDb();
	const table = getTable(entity);
	const scopeFilter = getScopeFilter(entity, projectId);

	const titleField = ENTITY_CONFIG[entity].titleField;
	const orderField = table[titleField] ?? table.updatedAt;
	const query = scopeFilter ? db.select().from(table).where(scopeFilter) : db.select().from(table);
	return query.orderBy(asc(orderField));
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

	if (entity === 'objects') {
		return db
			.select({
				id: objectEvents.id,
				notes: objectEvents.notes,
				eventId: events.id,
				eventTitle: events.title,
				actorId: actors.id,
				actorName: actors.name,
				referenceId: references.id,
				referenceTitle: references.title
			})
			.from(objectEvents)
			.leftJoin(events, eq(objectEvents.eventId, events.id))
			.leftJoin(actors, eq(objectEvents.actorId, actors.id))
			.leftJoin(references, eq(objectEvents.referenceId, references.id))
			.where(and(eq(objectEvents.objectId, id), eq(objectEvents.projectId, projectId)))
			.orderBy(desc(objectEvents.updatedAt));
	}

	if (entity === 'actors') {
		return db
			.select({
				id: objectEvents.id,
				notes: objectEvents.notes,
				objectId: objects.id,
				objectTitle: objects.title,
				eventId: events.id,
				eventTitle: events.title,
				referenceId: references.id,
				referenceTitle: references.title
			})
			.from(objectEvents)
			.leftJoin(objects, eq(objectEvents.objectId, objects.id))
			.leftJoin(events, eq(objectEvents.eventId, events.id))
			.leftJoin(references, eq(objectEvents.referenceId, references.id))
			.where(and(eq(objectEvents.actorId, id), eq(objectEvents.projectId, projectId)))
			.orderBy(desc(objectEvents.updatedAt));
	}

	if (entity === 'events') {
		return db
			.select({
				id: objectEvents.id,
				notes: objectEvents.notes,
				objectId: objects.id,
				objectTitle: objects.title,
				actorId: actors.id,
				actorName: actors.name,
				referenceId: references.id,
				referenceTitle: references.title
			})
			.from(objectEvents)
			.leftJoin(objects, eq(objectEvents.objectId, objects.id))
			.leftJoin(actors, eq(objectEvents.actorId, actors.id))
			.leftJoin(references, eq(objectEvents.referenceId, references.id))
			.where(and(eq(objectEvents.eventId, id), eq(objectEvents.projectId, projectId)))
			.orderBy(desc(objectEvents.updatedAt));
	}

	if (entity === 'references') {
		return db
			.select({
				id: objectEvents.id,
				notes: objectEvents.notes,
				objectId: objects.id,
				objectTitle: objects.title,
				eventId: events.id,
				eventTitle: events.title,
				actorId: actors.id,
				actorName: actors.name
			})
			.from(objectEvents)
			.leftJoin(objects, eq(objectEvents.objectId, objects.id))
			.leftJoin(events, eq(objectEvents.eventId, events.id))
			.leftJoin(actors, eq(objectEvents.actorId, actors.id))
			.where(and(eq(objectEvents.referenceId, id), eq(objectEvents.projectId, projectId)))
			.orderBy(desc(objectEvents.updatedAt));
	}

	if (entity === 'object-events') {
		const [relation] = await db
			.select({
				id: objectEvents.id,
				notes: objectEvents.notes,
				objectId: objects.id,
				objectTitle: objects.title,
				eventId: events.id,
				eventTitle: events.title,
				actorId: actors.id,
				actorName: actors.name,
				referenceId: references.id,
				referenceTitle: references.title
			})
			.from(objectEvents)
			.leftJoin(objects, eq(objectEvents.objectId, objects.id))
			.leftJoin(events, eq(objectEvents.eventId, events.id))
			.leftJoin(actors, eq(objectEvents.actorId, actors.id))
			.leftJoin(references, eq(objectEvents.referenceId, references.id))
			.where(and(eq(objectEvents.id, id), eq(objectEvents.projectId, projectId)))
			.limit(1);

		return relation ?? null;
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
