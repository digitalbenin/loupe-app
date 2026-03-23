import {
	getDashboardSummary,
	getProjectById,
	listRecords,
	createRecord,
	getRelatedRecords
} from '$lib/db/queries.js';

import { wrapDbCall } from './db-utils.js';

export function listProjects() {
	return wrapDbCall(async () => listRecords('projects'));
}

export function getProject(id) {
	return wrapDbCall(async () => getProjectById(id));
}

export function createProject(values) {
	return wrapDbCall(async () => createRecord('projects', values));
}

export function getProjectSummary(projectId) {
	return wrapDbCall(async () => getDashboardSummary(projectId));
}

export function getProjectRelations(projectId) {
	return wrapDbCall(async () => getRelatedRecords('projects', projectId));
}
