import {
	countRecords,
	createRecord,
	deleteRecord,
	getDashboardSummary,
	getProjectById,
	getRecentItemsPerEntity,
	getRelatedRecords,
	queryProjectObjectsWithEvents as queryProjectObjectsWithEventsQuery,
	queryProjectObjectsWithEventsPage as queryProjectObjectsWithEventsPageQuery,
	queryProjectObjectFilterFacets as queryProjectObjectFilterFacetsQuery,
	getProjectContextOptions as getProjectContextOptionsQuery,
	listProjectsWithCounts as listProjectsWithCountsQuery,
	listRecords,
	addRelationCountsToRecords,
	listRecentRecords
} from '$lib/db/queries.js';

import { getProjectMediaSize as getProjectMediaSizeService } from '$lib/services/assets.js';

import { wrapDbCall } from './result.js';

export function listProjects() {
	return wrapDbCall(async () => listRecords('projects'));
}

export function listProjectsWithCounts() {
	return wrapDbCall(async () => listProjectsWithCountsQuery());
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

export function queryProjectObjectsWithEvents(projectId, options = {}) {
	return wrapDbCall(async () => queryProjectObjectsWithEventsQuery(projectId, options));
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

export function countProjectObjects(projectId) {
	return wrapDbCall(async () => countRecords('objects', projectId));
}

export function countProjectEvents(projectId) {
	return wrapDbCall(async () => countRecords('events', projectId));
}

export function countProjectActors(projectId) {
	return wrapDbCall(async () => countRecords('actors', projectId));
}

export function countProjectReferences(projectId) {
	return wrapDbCall(async () => countRecords('references', projectId));
}

export function getProjectMediaSize(projectId) {
	return wrapDbCall(() => getProjectMediaSizeService(projectId));
}

export function getProjectRecentObjects(projectId, limit = 5) {
	return wrapDbCall(async () => {
		const objects = await listRecentRecords('objects', projectId, limit);
		return addRelationCountsToRecords('objects', projectId, objects);
	});
}

export function getProjectContextOptions(projectId, options = {}) {
	return wrapDbCall(async () => getProjectContextOptionsQuery(projectId, options));
}
