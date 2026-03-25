import { createRecord, getRecordById, getRelatedRecords, listRecords } from '$lib/db/queries.js';

import { wrapDbCall } from './db-utils.js';

export function listReferences(projectId, options = {}) {
	return wrapDbCall(async () => listRecords('references', projectId, options));
}

export function getReference(id, projectId) {
	return wrapDbCall(async () => getRecordById('references', id, projectId));
}

export function createReference(values) {
	return wrapDbCall(async () => createRecord('references', values));
}

export function getReferenceRelations(id, projectId) {
	return wrapDbCall(async () => getRelatedRecords('references', id, projectId));
}

export function getReferenceLinkedData(id, projectId) {
	return wrapDbCall(async () => ({
		linkedEvents: await getRelatedRecords('references', id, projectId)
	}));
}
