import { createRecord, getRecordById, getRelatedRecords, listRecords } from '$lib/db/queries.js';

import { wrapDbCall } from './db-utils.js';

export function listEvents(projectId) {
	return wrapDbCall(async () => listRecords('events', projectId));
}

export function getEvent(id, projectId) {
	return wrapDbCall(async () => getRecordById('events', id, projectId));
}

export function createEvent(values) {
	return wrapDbCall(async () => createRecord('events', values));
}

export function getEventLinkedData(id, projectId) {
	return wrapDbCall(async () => {
		const linkedObjects = await getRelatedRecords('events', id, projectId);
		const actorMap = new Map();

		for (const link of linkedObjects) {
			if (!link.actorId) {
				continue;
			}

			if (!actorMap.has(link.actorId)) {
				actorMap.set(link.actorId, {
					actorId: link.actorId,
					actorName: link.actorName,
					objects: [],
					references: [],
					notes: []
				});
			}

			const actor = actorMap.get(link.actorId);

			if (link.objectId && link.objectTitle && !actor.objects.some((object) => object.id === link.objectId)) {
				actor.objects.push({ id: link.objectId, title: link.objectTitle });
			}

			if (
				link.referenceId &&
				link.referenceTitle &&
				!actor.references.some((reference) => reference.id === link.referenceId)
			) {
				actor.references.push({ id: link.referenceId, title: link.referenceTitle });
			}

			if (link.notes && !actor.notes.includes(link.notes)) {
				actor.notes.push(link.notes);
			}
		}

		return {
			linkedObjects,
			linkedActors: Array.from(actorMap.values())
		};
	});
}
