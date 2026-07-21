import { inArray, sql } from 'drizzle-orm';

import { PROJECT_HOME_SEARCH_FIELD_DEFINITIONS } from '$lib/config/project-home-search-fields.js';
import { parseObjectEventActorRoleFilter } from '$lib/utils/object-event-actor-filters.js';

import { events, objectEvents, objects } from '../schema.js';

export { normalizeStringArray } from '$lib/utils/payload.js';

export function toFilterDate(value) {
	const trimmed = String(value ?? '').trim();
	if (!trimmed) {
		return null;
	}

	const date = new Date(`${trimmed}T00:00:00Z`);
	return Number.isFinite(date.getTime()) ? trimmed : null;
}

export function normalizeSearchRows(searchFields, searchTerms) {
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

const OBJ_TEXT_COLUMNS = ['title', 'inventoryNumber', 'link'];
const EV_TEXT_COLUMNS = ['title', 'description', 'notes', 'price', 'currency', 'locationStart', 'locationEnd'];


function escapeLikePattern(term) {
	return term.replace(/[%_\\]/g, '\\$&');
}

const ilike = (col, term) => sql`${col} ILIKE ${'%' + escapeLikePattern(term) + '%'} ESCAPE '\\'`;

export function buildTextSearchColumnConditions(searchRows, projectId) {
	if (!Array.isArray(searchRows) || searchRows.length === 0) {
		return { objectConds: [], eventConds: [], allScopeConds: [] };
	}

	const objectConds = [];
	const eventConds = [];
	const allScopeConds = [];

	for (const { field, term } of searchRows) {
		const definition = PROJECT_HOME_SEARCH_FIELD_DEFINITIONS[field] ?? PROJECT_HOME_SEARCH_FIELD_DEFINITIONS.all;
		if (!definition) continue;

		if (definition.scope === 'objects') {
			if (definition.field === 'metadata') {
				objectConds.push(sql`cast(${objects.metadata} as text) ILIKE ${'%' + escapeLikePattern(term) + '%'} ESCAPE '\\'`);
			} else if (definition.field) {
				objectConds.push(ilike(objects[definition.field], term));
			} else {
				for (const col of OBJ_TEXT_COLUMNS) objectConds.push(ilike(objects[col], term));
				objectConds.push(sql`cast(${objects.metadata} as text) ILIKE ${'%' + escapeLikePattern(term) + '%'} ESCAPE '\\'`);
			}
		}

		if (definition.scope === 'events') {
			for (const col of EV_TEXT_COLUMNS) eventConds.push(ilike(events[col], term));
		}

		if (definition.scope === 'all') {
			const objParts = [
				...OBJ_TEXT_COLUMNS.map(col => ilike(objects[col], term)),
				sql`cast(${objects.metadata} as text) ILIKE ${'%' + escapeLikePattern(term) + '%'} ESCAPE '\\'`
			];
			const evParts = EV_TEXT_COLUMNS.map(col => ilike(events[col], term));

			allScopeConds.push(sql`(${sql.join(objParts, sql` OR `)} OR EXISTS (
				SELECT 1 FROM ${objectEvents}
				INNER JOIN ${events} ON ${events.id} = ${objectEvents.eventId}
				WHERE ${objectEvents.objectId} = ${objects.id}
					AND ${objectEvents.projectId} = ${projectId}
					AND (${sql.join(evParts, sql` OR `)})
			))`);
		}
	}

	return { objectConds, eventConds, allScopeConds };
}

export function buildEventFilterConditions(eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters, actorAndMode = false) {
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

	// Group actor conditions by actor ID so we can apply per-actor OR logic
	// and inter-actor OR/AND logic based on actorAndMode.
	const perActorSql = new Map();
	for (const actorId of actorIdFilters ?? []) {
		if (!perActorSql.has(actorId)) perActorSql.set(actorId, []);
		const conds = perActorSql.get(actorId);
		conds.push(sql`${objectEvents.sourceActorIds} ? ${actorId}`);
		conds.push(sql`${objectEvents.targetActorIds} ? ${actorId}`);
		conds.push(sql`${objectEvents.intermediateActorIds} ? ${actorId}`);
	}
	for (const filterValue of actorRoleFilters ?? []) {
		const parsed = parseObjectEventActorRoleFilter(filterValue);
		if (!parsed) continue;
		if (!perActorSql.has(parsed.actorId)) perActorSql.set(parsed.actorId, []);
		const conds = perActorSql.get(parsed.actorId);
		const column = parsed.roleKey === 'source'
			? objectEvents.sourceActorIds
			: parsed.roleKey === 'target'
				? objectEvents.targetActorIds
				: objectEvents.intermediateActorIds;
		conds.push(sql`${column} ? ${parsed.actorId}`);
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

	return conditions;
}
