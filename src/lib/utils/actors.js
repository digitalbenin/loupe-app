import { createRecord, getRecordById, getRelatedRecords, listRecords } from '$lib/db/queries.js';

import { wrapDbCall } from './db-utils.js';

export function listActors(projectId, options = {}) {
	return wrapDbCall(async () => listRecords('actors', projectId, options));
}

export function getActor(id, projectId) {
	return wrapDbCall(async () => getRecordById('actors', id, projectId));
}

export function createActor(values) {
	return wrapDbCall(async () => createRecord('actors', values));
}

export function getActorRelations(id, projectId) {
	return wrapDbCall(async () => getRelatedRecords('actors', id, projectId));
}

export function getActorLinkedData(id, projectId) {
	return wrapDbCall(async () => ({
		linkedEvents: await getRelatedRecords('actors', id, projectId)
	}));
}
