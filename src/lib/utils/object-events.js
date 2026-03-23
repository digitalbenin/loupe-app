import { createRecord, getRecordById, getRelatedRecords, listRecords } from '$lib/db/queries.js';

import { wrapDbCall } from './db-utils.js';

export function listObjectEvents(projectId) {
	return wrapDbCall(async () => listRecords('object-events', projectId));
}

export function getObjectEvent(id, projectId) {
	return wrapDbCall(async () => getRecordById('object-events', id, projectId));
}

export function createObjectEvent(values) {
	return wrapDbCall(async () => createRecord('object-events', values));
}

export function getObjectEventRelations(id, projectId) {
	return wrapDbCall(async () => getRelatedRecords('object-events', id, projectId));
}
