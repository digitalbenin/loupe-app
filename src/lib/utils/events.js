import { createRecord, getRecordById, getRelatedRecords, listRecords } from '$lib/db/queries.js';

import { wrapDbCall } from './db-utils.js';

export function listEvents(projectId, options = {}) {
	return wrapDbCall(async () => listRecords('events', projectId, options));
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
		const referenceMap = new Map();

		for (const link of linkedObjects) {
				for (const actorEntry of link.actors ?? []) {
					if (!actorMap.has(actorEntry.id)) {
						actorMap.set(actorEntry.id, {
							actorId: actorEntry.id,
							actorName: actorEntry.name,
							objects: [],
							references: [],
							notes: []
						});
					}

					const actor = actorMap.get(actorEntry.id);

					for (const objectEntry of link.objects ?? []) {
						if (!actor.objects.some((object) => object.id === objectEntry.id)) {
							actor.objects.push({ id: objectEntry.id, title: objectEntry.title });
						}
					}

					for (const referenceEntry of link.references ?? []) {
						if (!actor.references.some((reference) => reference.id === referenceEntry.id)) {
							actor.references.push({ id: referenceEntry.id, title: referenceEntry.title });
						}
					}

					if (link.notes && !actor.notes.includes(link.notes)) {
						actor.notes.push(link.notes);
					}
				}

			for (const referenceEntry of link.references ?? []) {
				if (!referenceMap.has(referenceEntry.id)) {
					referenceMap.set(referenceEntry.id, {
						referenceId: referenceEntry.id,
						referenceTitle: referenceEntry.title,
						objects: [],
						actors: [],
						notes: []
					});
				}

				const reference = referenceMap.get(referenceEntry.id);

				for (const objectEntry of link.objects ?? []) {
					if (!reference.objects.some((object) => object.id === objectEntry.id)) {
						reference.objects.push({ id: objectEntry.id, title: objectEntry.title });
					}
				}

				for (const actorEntry of link.actors ?? []) {
					if (!reference.actors.some((actor) => actor.id === actorEntry.id)) {
						reference.actors.push({ id: actorEntry.id, name: actorEntry.name });
					}
				}

				if (link.notes && !reference.notes.includes(link.notes)) {
					reference.notes.push(link.notes);
				}
			}
		}

		return {
			linkedObjects,
			linkedActors: Array.from(actorMap.values()),
			linkedReferences: Array.from(referenceMap.values())
		};
	});
}
