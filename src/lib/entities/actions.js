import { getEntityConfig } from '$lib/config/entities.js';

import { processAndStoreImages } from '$lib/utils/assets.js';
import { createActor } from '$lib/utils/actors.js';
import { createEvent } from '$lib/utils/events.js';
import { createObjectEvent } from '$lib/utils/object-events.js';
import { createObject } from '$lib/utils/objects.js';
import { createProject } from '$lib/utils/projects.js';
import { createReference } from '$lib/utils/references.js';

const createHandlers = {
	projects: createProject,
	objects: createObject,
	actors: createActor,
	events: createEvent,
	references: createReference,
	'object-events': createObjectEvent
};

function now() {
	return new Date().toISOString();
}

function parseJsonField(value, fallback) {
	if (Array.isArray(value)) {
		const entries = value.filter((entry) => entry?.key || entry?.value);
		if (!entries.length) {
			return fallback;
		}

		return Object.fromEntries(entries.map((entry) => [entry.key, entry.value]));
	}

	if (value && typeof value === 'object') {
		return Object.keys(value).length ? value : fallback;
	}

	if (!value?.trim()) {
		return fallback;
	}

	return JSON.parse(value);
}

function normalizeOptionalValue(value) {
	return value ? value : null;
}

export async function createEntityRecord(entity, values, files = []) {
	const config = getEntityConfig(entity);
	const createHandler = createHandlers[entity];

	if (!config || !createHandler) {
		throw new Error(`Unsupported entity: ${entity}`);
	}

	const timestamp = now();
	const recordId = crypto.randomUUID();
	const projectId = config.projectScoped ? values.projectId : null;
	const payload = {
		id: recordId,
		createdAt: timestamp,
		updatedAt: timestamp
	};

	if (config.projectScoped) {
		payload.projectId = projectId;
	}

	for (const field of config.fields) {
		if (field.type === 'files') {
			continue;
		}

		if (field.type === 'json') {
			payload[field.name] = parseJsonField(values[field.name], {});
			continue;
		}

		if (field.type === 'entity-select') {
			payload[field.name] = normalizeOptionalValue(values[field.name]);
			continue;
		}

		payload[field.name] = normalizeOptionalValue(values[field.name]);
	}

	if (files.length && projectId) {
		const storedPaths = await processAndStoreImages(files, {
			projectId,
			entity,
			recordId
		});

		if ('media' in payload || config.fields.some((field) => field.name === 'media')) {
			payload.media = storedPaths;
		}
	}

	const result = await createHandler(payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}
import { updateRecord, deleteRecord } from '$lib/db/queries.js';
import { wrapDbCall } from '$lib/utils/db-utils.js';

export async function createObjectEventLink(values) {
	const timestamp = now();
	const payload = {
		id: crypto.randomUUID(),
		projectId: values.projectId,
		objectId: values.objectId,
		eventId: values.eventId,
		actorId: normalizeOptionalValue(values.actorId),
		referenceId: normalizeOptionalValue(values.referenceId),
		notes: normalizeOptionalValue(values.notes),
		createdAt: timestamp,
		updatedAt: timestamp
	};

	const result = await createObjectEvent(payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function updateObjectEventLink(id, values) {
	const payload = {
		objectId: values.objectId,
		eventId: values.eventId,
		actorId: normalizeOptionalValue(values.actorId),
		referenceId: normalizeOptionalValue(values.referenceId),
		notes: normalizeOptionalValue(values.notes),
		updatedAt: now()
	};

	const result = await wrapDbCall(async () => updateRecord('object-events', id, payload));

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function updateEntityRecord(entity, id, values, files = []) {
	const config = getEntityConfig(entity);

	if (!config) {
		throw new Error(`Unsupported entity: ${entity}`);
	}

	const timestamp = now();
	const projectId = config.projectScoped ? values.projectId : null;
	const payload = {
		updatedAt: timestamp
	};

	for (const field of config.fields) {
		if (field.type === 'files') {
			if (field.name in values && Array.isArray(values[field.name])) {
				payload[field.name] = values[field.name];
			}
			continue;
		}

		if (field.name in values) {
			if (field.type === 'json') {
				payload[field.name] = parseJsonField(values[field.name], {});
			} else {
				payload[field.name] = normalizeOptionalValue(values[field.name]);
			}
		}
	}

	if (files.length && projectId) {
		const storedPaths = await processAndStoreImages(files, {
			projectId,
			entity,
			recordId: id
		});

		if ('media' in payload || config.fields.some((field) => field.name === 'media')) {
			payload.media = Array.from(new Set([...(payload.media || []), ...storedPaths]));
		}
	}

	const result = await wrapDbCall(async () => updateRecord(entity, id, payload));

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function deleteEntityRecord(entity, id) {
	const result = await wrapDbCall(async () => deleteRecord(entity, id));
	if (result.error) {
		throw new Error(result.error);
	}
	return result.data;
}

export async function deleteObjectEventLink(id) {
	return deleteEntityRecord('object-events', id);
}
