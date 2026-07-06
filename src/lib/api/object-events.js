import { asc, eq } from 'drizzle-orm';

import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
import { getDb } from '$lib/db/client.js';
import { objectEvents } from '$lib/db/schema.js';
import {
	createRecord,
	deleteRecord,
	getNextObjectEventSortOrder as dbGetNextObjectEventSortOrder,
	getRecordById,
	listRecords,
	updateRecord
} from '$lib/db/queries.js';
import { normalizeStringArray, normalizeOptionalValue } from '$lib/utils/payload.js';

import { now } from '$lib/utils/payload.js';

import { wrapDbCall } from './result.js';

function normalizeObjectEventActorRoleValues(values) {
	const normalized = Object.fromEntries(
		OBJECT_EVENT_ACTOR_ROLES.map((role) => [role.idsField, normalizeStringArray(values?.[role.idsField])])
	);

	const hasGroupedActors = OBJECT_EVENT_ACTOR_ROLES.some(
		(role) => role.idsField in (values ?? {})
	);

	if (!hasGroupedActors && Array.isArray(values?.actorIds)) {
		normalized.intermediateActorIds = normalizeStringArray(values.actorIds);
	}

	return normalized;
}

export function listObjectEvents(projectId) {
	return wrapDbCall(async () => listRecords('object-events', projectId));
}

export function getObjectEvent(id, projectId) {
	return wrapDbCall(async () => getRecordById('object-events', id, projectId));
}

export function createObjectEvent(values) {
	return wrapDbCall(async () => createRecord('object-events', values));
}

// Returns the next available `sortOrder` for a new link on the given object.
// Throws on database failure — the caller cannot meaningfully proceed without
// a value, so we surface the error directly instead of returning an envelope.
export async function getNextObjectEventSortOrder(projectId, objectId) {
	return dbGetNextObjectEventSortOrder(projectId, objectId);
}

export function listAllObjectEventRecords(projectId) {
	return wrapDbCall(async () => {
		const db = await getDb();
		return db
			.select()
			.from(objectEvents)
			.where(eq(objectEvents.projectId, projectId))
			.orderBy(
				asc(objectEvents.objectId),
				asc(objectEvents.sortOrder),
				asc(objectEvents.createdAt),
				asc(objectEvents.id)
			);
	});
}

// Object-event link lifecycle. The join table is not a top-level entity,
// so these functions don't go through `entity-lifecycle.js`. They share
// `normalizeObjectEventActorRoleValues` to fold legacy `actorIds` payloads
// into the modern `sourceActorIds` / `targetActorIds` / `intermediateActorIds`
// triple.

export async function createObjectEventLink(values) {
	const timestamp = now();
	const actorRoleValues = normalizeObjectEventActorRoleValues(values);
	const objectId = normalizeOptionalValue(values.objectId);
	const sortOrder = objectId
		? await getNextObjectEventSortOrder(values.projectId, objectId)
		: 0;

	const payload = {
		id: crypto.randomUUID(),
		projectId: values.projectId,
		objectId,
		eventId: values.eventId,
		...actorRoleValues,
		referenceIds: normalizeStringArray(values.referenceIds),
		sortOrder,
		notes: normalizeOptionalValue(values.notes),
		createdAt: timestamp,
		updatedAt: timestamp
	};

	if (!payload.objectId) {
		throw new Error('An object is required.');
	}

	const result = await createObjectEvent(payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function updateObjectEventLink(id, values) {
	const actorRoleValues = normalizeObjectEventActorRoleValues(values);
	const payload = {
		objectId: normalizeOptionalValue(values.objectId),
		eventId: values.eventId,
		...actorRoleValues,
		referenceIds: normalizeStringArray(values.referenceIds),
		notes: normalizeOptionalValue(values.notes),
		updatedAt: now()
	};

	if (!payload.objectId) {
		throw new Error('An object is required.');
	}

	const result = await updateRecord('object-events', id, payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function deleteObjectEventLink(id) {
	const result = await deleteRecord('object-events', id);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function reorderObjectEventLinks(objectId, orderedLinkIds) {
	const linkIds = Array.from(new Set((orderedLinkIds ?? []).filter(Boolean)));

	if (!objectId) {
		throw new Error('An object is required to reorder linked events.');
	}

	for (const [index, linkId] of linkIds.entries()) {
		const result = await updateRecord('object-events', linkId, {
			sortOrder: index,
			updatedAt: now()
		});

		if (result.error) {
			throw new Error(result.error);
		}
	}

	return linkIds;
}
