import {
	createRecord,
	deleteRecord,
	getDashboardSummary,
	getProjectById,
	getRecentItemsPerEntity,
	getRelatedRecords,
	listProjectObjectsWithEvents,
	listProjectObjectsWithEventsPage,
	getProjectObjectFilterFacets,
	queryProjectObjectsWithEventsPage as queryProjectObjectsWithEventsPageQuery,
	queryProjectObjectFilterFacets as queryProjectObjectFilterFacetsQuery,
	getProjectContextOptions as getProjectContextOptionsQuery,
	listRecords,
	updateRecord
} from '$lib/db/queries.js';

import { wrapDbCall } from './result.js';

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

export function queryProjectObjectsWithEventsPage(projectId, options = {}) {
	return wrapDbCall(async () => queryProjectObjectsWithEventsPageQuery(projectId, options));
}

export function queryProjectFilterFacets(projectId, options = {}) {
	return wrapDbCall(async () => queryProjectObjectFilterFacetsQuery(projectId, options));
}

export function listEntityRecords(entity, projectId, options = {}) {
	return wrapDbCall(async () => listRecords(entity, projectId, options));
}

export function getProjectContextOptions(projectId, options = {}) {
	return wrapDbCall(async () => getProjectContextOptionsQuery(projectId, options));
}
