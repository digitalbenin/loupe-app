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

export function getEventRelations(id, projectId) {
	return wrapDbCall(async () => getRelatedRecords('events', id, projectId));
}
