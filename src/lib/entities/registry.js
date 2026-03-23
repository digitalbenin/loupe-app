import { getProjectContextOptions } from '$lib/db/queries.js';
import { ENTITY_CONFIG, getEntityConfig, isValidEntity } from '$lib/config/entities.js';

import * as actorsUtils from '$lib/utils/actors.js';
import * as eventsUtils from '$lib/utils/events.js';
import * as objectEventsUtils from '$lib/utils/object-events.js';
import * as objectsUtils from '$lib/utils/objects.js';
import * as projectsUtils from '$lib/utils/projects.js';
import * as referencesUtils from '$lib/utils/references.js';

const entityUtils = {
	projects: projectsUtils,
	objects: objectsUtils,
	actors: actorsUtils,
	events: eventsUtils,
	references: referencesUtils,
	'object-events': objectEventsUtils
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
		relations: objectsUtils.getObjectRelations
	},
	actors: {
		list: actorsUtils.listActors,
		get: actorsUtils.getActor,
		relations: actorsUtils.getActorRelations
	},
	events: {
		list: eventsUtils.listEvents,
		get: eventsUtils.getEvent,
		relations: eventsUtils.getEventRelations
	},
	references: {
		list: referencesUtils.listReferences,
		get: referencesUtils.getReference,
		relations: referencesUtils.getReferenceRelations
	},
	'object-events': {
		list: objectEventsUtils.listObjectEvents,
		get: objectEventsUtils.getObjectEvent,
		relations: objectEventsUtils.getObjectEventRelations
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

	const selectOptions = await getProjectContextOptions(projectId);
	return {
		config,
		selectOptions
	};
}

export { ENTITY_CONFIG, getEntityConfig, isValidEntity };
