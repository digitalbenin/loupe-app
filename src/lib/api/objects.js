import {
	createRecord,
	createRecords,
	getRecordById,
	getRelatedRecords,
	listRecords
} from '$lib/db/queries.js';

import { wrapDbCall } from './result.js';

export function listObjects(projectId, options = {}) {
	return wrapDbCall(async () => listRecords('objects', projectId, options));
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
		linkedEvents: (await getRelatedRecords('objects', id, projectId)) ?? []
	}));
}
