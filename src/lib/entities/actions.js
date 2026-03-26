import { getEntityConfig } from '$lib/config/entities.js';
import { assertValidEntityForm } from '$lib/entities/validation.js';
import { normalizeEdtfValue } from '$lib/utils/edtf.js';

import { processAndStoreImages, removeProjectAssets } from '$lib/utils/assets.js';
import { createActor } from '$lib/utils/actors.js';
import { createEvent } from '$lib/utils/events.js';
import { createObjectEvent } from '$lib/utils/object-events.js';
import { createObject, createObjects } from '$lib/utils/objects.js';
import { createProject, deleteProject } from '$lib/utils/projects.js';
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
	if (typeof value === 'string') {
		const trimmed = value.trim();
		return trimmed || null;
	}

	return value ? value : null;
}

function normalizeIdArray(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	return Array.from(new Set(value.filter(Boolean)));
}

function normalizeFieldValue(field, value) {
	if (field.type === 'json') {
		return parseJsonField(value, {});
	}

	if (field.type === 'entity-select') {
		return normalizeOptionalValue(value);
	}

	if (field.type === 'select') {
		return normalizeOptionalValue(value);
	}

	if (field.type === 'edtf-interval') {
		return normalizeEdtfValue(value);
	}

	return normalizeOptionalValue(value);
}

export async function createEntityRecord(entity, values, files = []) {
	const config = getEntityConfig(entity);
	const createHandler = createHandlers[entity];

	if (!config || !createHandler) {
		throw new Error(`Unsupported entity: ${entity}`);
	}

	assertValidEntityForm(entity, values, config);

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

		payload[field.name] = normalizeFieldValue(field, values[field.name]);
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

export async function importObjectRecords(projectId, records) {
	if (!projectId) {
		throw new Error('A project is required to import objects.');
	}

	if (!Array.isArray(records) || records.length === 0) {
		throw new Error('No objects were provided for import.');
	}

	const timestamp = now();
	const payload = records.map((record) => ({
		id: crypto.randomUUID(),
		projectId,
		title: record.title,
		inventoryNumber: normalizeOptionalValue(record.inventoryNumber),
		link: normalizeOptionalValue(record.link),
		metadata: record.metadata ?? {},
		media: [],
		importMedia: Array.isArray(record.importMedia) ? record.importMedia : [],
		createdAt: timestamp,
		updatedAt: timestamp
	}));

	const result = await createObjects(payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function importObjectMediaRecords(projectId, assignments, options = {}) {
	if (!projectId) {
		throw new Error('A project is required to import media.');
	}

	if (!Array.isArray(assignments) || assignments.length === 0) {
		throw new Error('No media assignments were provided for import.');
	}

	const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
	const totalFiles = assignments.reduce(
		(sum, assignment) => sum + (assignment.files?.length ?? 0),
		0
	);
	let completedFiles = 0;

	const imported = [];

	for (const assignment of assignments) {
		onProgress?.({
			phase: 'object-start',
			objectId: assignment.objectId,
			objectTitle: assignment.objectTitle,
			completedFiles,
			totalFiles,
			currentFileName: null
		});

		const storedPaths = await processAndStoreImages(assignment.files, {
			projectId,
			entity: 'objects',
			recordId: assignment.objectId,
			startIndex: Array.isArray(assignment.currentMedia) ? assignment.currentMedia.length : 0,
			onFileStored: ({ file }) => {
				completedFiles += 1;
				onProgress?.({
					phase: 'file-stored',
					objectId: assignment.objectId,
					objectTitle: assignment.objectTitle,
					completedFiles,
					totalFiles,
					currentFileName: file.name
				});
			}
		});

		const nextMedia = Array.from(new Set([...(assignment.currentMedia ?? []), ...storedPaths]));
		const result = await wrapDbCall(async () =>
			updateRecord('objects', assignment.objectId, {
				media: nextMedia,
				updatedAt: now()
			})
		);

		if (result.error) {
			throw new Error(result.error);
		}

		imported.push({
			objectId: assignment.objectId,
			objectTitle: assignment.objectTitle,
			count: storedPaths.length,
			storedPaths
		});
	}

	onProgress?.({
		phase: 'complete',
		completedFiles,
		totalFiles,
		currentFileName: null,
		objectId: null,
		objectTitle: null
	});

	return imported;
}

import { updateRecord, deleteRecord } from '$lib/db/queries.js';
import { wrapDbCall } from '$lib/utils/db-utils.js';

export async function createObjectEventLink(values) {
	const timestamp = now();
	const payload = {
		id: crypto.randomUUID(),
		projectId: values.projectId,
		objectIds: normalizeIdArray(values.objectIds),
		eventId: values.eventId,
		actorIds: normalizeIdArray(values.actorIds),
		referenceIds: normalizeIdArray(values.referenceIds),
		notes: normalizeOptionalValue(values.notes),
		createdAt: timestamp,
		updatedAt: timestamp
	};

	if (!payload.objectIds.length) {
		throw new Error('At least one object is required.');
	}

	const result = await createObjectEvent(payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function updateObjectEventLink(id, values) {
	const payload = {
		objectIds: normalizeIdArray(values.objectIds),
		eventId: values.eventId,
		actorIds: normalizeIdArray(values.actorIds),
		referenceIds: normalizeIdArray(values.referenceIds),
		notes: normalizeOptionalValue(values.notes),
		updatedAt: now()
	};

	if (!payload.objectIds.length) {
		throw new Error('At least one object is required.');
	}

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

	assertValidEntityForm(entity, values, config);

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
			payload[field.name] = normalizeFieldValue(field, values[field.name]);
		}
	}

	if (files.length && projectId) {
		const storedPaths = await processAndStoreImages(files, {
			projectId,
			entity,
			recordId: id,
			startIndex: Array.isArray(payload.media) ? payload.media.length : 0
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

export async function deleteProjectRecord(id) {
	await removeProjectAssets(id);

	const result = await deleteProject(id);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function deleteObjectEventLink(id) {
	return deleteEntityRecord('object-events', id);
}
