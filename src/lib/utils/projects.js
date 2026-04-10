import {
	getDashboardSummary,
	getProjectById,
	listRecords,
	createRecord,
	updateRecord,
	deleteRecord,
	getRelatedRecords,
	getRecentItemsPerEntity,
	listProjectObjectsWithEvents,
	listProjectObjectsWithEventsPage,
	getProjectObjectFilterFacets,
	getProjectContextOptions as getProjectContextOptionsQuery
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

export function updateProject(id, values) {
	return wrapDbCall(async () => updateRecord('projects', id, values));
}

export function deleteProject(id) {
	return wrapDbCall(async () => deleteRecord('projects', id));
}

export function getProjectSummary(projectId) {
	return wrapDbCall(async () => getDashboardSummary(projectId));
}

export function getProjectRelations(projectId) {
	return wrapDbCall(async () => getRelatedRecords('projects', projectId));
}

export function getProjectRecentItems(projectId, limit = 5) {
	return wrapDbCall(async () => getRecentItemsPerEntity(projectId, limit));
}

export function getProjectObjectsWithEvents(projectId, options = {}) {
	return wrapDbCall(async () => listProjectObjectsWithEvents(projectId, options));
}

export function getProjectObjectsWithEventsPage(projectId, options = {}) {
	return wrapDbCall(async () => listProjectObjectsWithEventsPage(projectId, options));
}

export function getProjectFilterFacets(projectId, options = {}) {
	return wrapDbCall(async () => getProjectObjectFilterFacets(projectId, options));
}

export function getProjectContextOptions(projectId) {
	return wrapDbCall(async () => getProjectContextOptionsQuery(projectId));
}
