import { ENTITY_CONFIG, getEntityConfig, isValidEntity } from '$lib/config/entities.js';
import { getProjectContextOptions } from '$lib/api/projects.js';

import * as actorsUtils from '$lib/api/actors.js';
import * as eventsUtils from '$lib/api/events.js';
import * as objectsUtils from '$lib/api/objects.js';
import * as projectsUtils from '$lib/api/projects.js';
import * as referencesUtils from '$lib/api/references.js';

const entityUtils = {
	projects: projectsUtils,
	objects: objectsUtils,
	actors: actorsUtils,
	events: eventsUtils,
	references: referencesUtils
};

const entityOperations = {
	projects: {
		list: projectsUtils.listProjects,
		get: projectsUtils.getProject,
		relations: projectsUtils.getProjectRelations
	},
	objects: {
		list: objectsUtils.listObjects,
		get: objectsUtils.getObject,
		linked: objectsUtils.getObjectLinkedData
	},
	actors: {
		list: actorsUtils.listActors,
		get: actorsUtils.getActor,
		linked: actorsUtils.getActorLinkedData
	},
	events: {
		list: eventsUtils.listEvents,
		get: eventsUtils.getEvent,
		linked: eventsUtils.getEventLinkedData
	},
	references: {
		list: referencesUtils.listReferences,
		get: referencesUtils.getReference,
		linked: referencesUtils.getReferenceLinkedData
	}
};

export function getEntityUtils(entity) {
	return entityUtils[entity] ?? null;
}

export function getEntityOperations(entity) {
	return entityOperations[entity] ?? null;
}

export async function getEntityLoadContext(entity, projectId) {
	const config = getEntityConfig(entity);
	if (!config) {
		return null;
	}

	const result = await getProjectContextOptions(projectId);
	return {
		config,
		selectOptions: result?.data ?? {}
	};
}

export { ENTITY_CONFIG, getEntityConfig, isValidEntity };
