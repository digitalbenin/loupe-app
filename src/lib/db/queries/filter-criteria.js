import { inArray, sql } from 'drizzle-orm';

import { PROJECT_HOME_SEARCH_FIELD_DEFINITIONS } from '$lib/config/project-home-search-fields.js';
import { parseObjectEventActorRoleFilter } from '$lib/utils/object-event-actor-filters.js';

import { events, objectEvents, objects } from '../schema.js';

export function toFilterDate(value) {
	const trimmed = String(value ?? '').trim();
	if (!trimmed) {
		return null;
	}

	const date = new Date(`${trimmed}T00:00:00Z`);
	return Number.isFinite(date.getTime()) ? trimmed : null;
}

export function normalizeStringArray(values) {
	if (Array.isArray(values)) {
		return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
	}

	const single = String(values ?? '').trim();
	return single ? [single] : [];
}

export function normalizeIdList(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	return value.filter(Boolean);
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

const ilike = (col, term) => sql`${col} ILIKE ${'%' + term + '%'}`;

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
				objectConds.push(sql`cast(${objects.metadata} as text) ILIKE ${'%' + term + '%'}`);
			} else if (definition.field) {
				objectConds.push(ilike(objects[definition.field], term));
			} else {
				for (const col of OBJ_TEXT_COLUMNS) objectConds.push(ilike(objects[col], term));
				objectConds.push(sql`cast(${objects.metadata} as text) ILIKE ${'%' + term + '%'}`);
			}
		}

		if (definition.scope === 'events') {
			for (const col of EV_TEXT_COLUMNS) eventConds.push(ilike(events[col], term));
		}

		if (definition.scope === 'all') {
			const objParts = [
				...OBJ_TEXT_COLUMNS.map(col => ilike(objects[col], term)),
				sql`cast(${objects.metadata} as text) ILIKE ${'%' + term + '%'}`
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

export function buildEventFilterConditions(eventTypeFilters, eventDateFrom, eventDateTo, actorIdFilters, actorRoleFilters) {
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
