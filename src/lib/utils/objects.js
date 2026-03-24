import {
	createRecord,
	createRecords,
	getRecordById,
	getRelatedRecords,
	listRecords
} from '$lib/db/queries.js';

import { wrapDbCall } from './db-utils.js';

export function listObjects(projectId) {
	return wrapDbCall(async () => listRecords('objects', projectId));
}

export function getObject(id, projectId) {
	return wrapDbCall(async () => getRecordById('objects', id, projectId));
}

export function createObject(values) {
	return wrapDbCall(async () => createRecord('objects', values));
}

export function createObjects(values) {
	return wrapDbCall(async () => createRecords('objects', values));
}

export function getObjectLinkedData(id, projectId) {
	return wrapDbCall(async () => ({
		linkedEvents: await getRelatedRecords('objects', id, projectId)
	}));
}
