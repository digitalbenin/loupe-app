import { getEntityConfig } from '$lib/config/entities.js';
import { assertValidEntityForm } from '$lib/entities/validation.js';
import { normalizeEdtfValue } from '$lib/utils/edtf.js';

import {
	mergeMediaEntries,
	normalizeMediaEntries,
	processAndStoreImages,
	removeProjectAssets
} from '$lib/utils/assets.js';
import { createActor } from '$lib/utils/actors.js';
import { createEvent } from '$lib/utils/events.js';
import { createObjectEvent } from '$lib/utils/object-events.js';
import { createObject, createObjects } from '$lib/utils/objects.js';
import { createProject, deleteProject } from '$lib/utils/projects.js';
import { createReference } from '$lib/utils/references.js';

import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';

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

function normalizeOptionalValue(value, { preserveEmptyString = false } = {}) {
	if (typeof value === 'string') {
		const trimmed = value.trim();
		return trimmed || (preserveEmptyString ? '' : null);
	}

	return value ? value : null;
}

function normalizeIdArray(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	return Array.from(new Set(value.filter(Boolean)));
}

function normalizeUrlListValue(value) {
	const items = Array.isArray(value)
		? value
		: typeof value === 'string'
			? value.split(/\r?\n/)
			: value && typeof value === 'object'
				? Object.values(value)
				: [];

	return Array.from(
		new Set(
			items
				.map((entry) =>
					normalizeOptionalValue(typeof entry === 'string' ? entry : entry?.value)
				)
				.filter(Boolean)
		)
	);
}

function normalizeFieldValue(field, value) {
	if (field.type === 'json') {
		return parseJsonField(value, {});
	}

	if (field.type === 'url-list') {
		return normalizeUrlListValue(value);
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

	return normalizeOptionalValue(value, {
		preserveEmptyString: field.preserveEmpty === true
	});
}

function normalizeObjectEventActorRoleValues(values) {
	const normalized = Object.fromEntries(
		OBJECT_EVENT_ACTOR_ROLES.map((role) => [role.idsField, normalizeIdArray(values?.[role.idsField])])
	);

	const hasGroupedActors = OBJECT_EVENT_ACTOR_ROLES.some(
		(role) => role.idsField in (values ?? {})
	);

	if (!hasGroupedActors && Array.isArray(values?.actorIds)) {
		normalized.intermediateActorIds = normalizeIdArray(values.actorIds);
	}

	return normalized;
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
		const storedMedia = await processAndStoreImages(files, {
			projectId,
			entity,
			recordId
		});

		if ('media' in payload || config.fields.some((field) => field.name === 'media')) {
			payload.media = storedMedia;
		}
	}

	const result = await createHandler(payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}


function buildImportedEntityPayload(entity, projectId, record, timestamp) {
	const commonFields = {
		id: crypto.randomUUID(),
		projectId,
		createdAt: timestamp,
		updatedAt: timestamp
	};

	if (entity === 'objects') {
		return {
			...commonFields,
			title: record.title,
			inventoryNumber: normalizeOptionalValue(record.inventoryNumber),
			link: normalizeOptionalValue(record.link),
			metadata: record.metadata ?? {},
			media: normalizeMediaEntries(record.media),
			importMedia: Array.isArray(record.importMedia) ? record.importMedia : []
		};
	}

	if (entity === 'actors') {
		return {
			...commonFields,
			name: record.name,
			description: normalizeOptionalValue(record.description),
			viafId: normalizeOptionalValue(record.viafId),
			wikidataId: normalizeOptionalValue(record.wikidataId),
			links: Array.isArray(record.links) ? record.links : []
		};
	}

	if (entity === 'events') {
		return {
			...commonFields,
			title: normalizeOptionalValue(record.title, { preserveEmptyString: true }),
			type: record.type,
			dateEdtf: normalizeOptionalValue(record.dateEdtf),
			locationStart: normalizeOptionalValue(record.locationStart),
			locationEnd: normalizeOptionalValue(record.locationEnd),
			description: normalizeOptionalValue(record.description),
			notes: normalizeOptionalValue(record.notes),
			price: normalizeOptionalValue(record.price),
			currency: normalizeOptionalValue(record.currency)
		};
	}

	if (entity === 'references') {
		return {
			...commonFields,
			title: record.title,
			link: normalizeOptionalValue(record.link),
			description: normalizeOptionalValue(record.description),
			media: normalizeMediaEntries(record.media),
			importMedia: Array.isArray(record.importMedia) ? record.importMedia : []
		};
	}

	throw new Error(`Unsupported import entity: ${entity}`);
}

function getImportEntityLabel(entity) {
	return getEntityConfig(entity)?.label.toLowerCase() ?? entity;
}

export async function importEntityRecords(projectId, entity, records) {
	if (!projectId) {
		throw new Error('A project is required to import entities.');
	}

	if (!Array.isArray(records) || records.length === 0) {
		throw new Error(`No ${getImportEntityLabel(entity)} were provided for import.`);
	}

	if (!['objects', 'actors', 'events', 'references'].includes(entity)) {
		throw new Error(`Unsupported import entity: ${entity}`);
	}

	const timestamp = now();
	const payload = records.map((record) => buildImportedEntityPayload(entity, projectId, record, timestamp));

	const result = await wrapDbCall(async () => createDbRecords(entity, payload));

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function importObjectRecords(projectId, records) {
	return importEntityRecords(projectId, 'objects', records);
}

export async function importEntityMediaRecords(projectId, entity, assignments, options = {}) {
	if (!projectId) {
		throw new Error('A project is required to import media.');
	}

	if (!Array.isArray(assignments) || assignments.length === 0) {
		throw new Error('No media assignments were provided for import.');
	}

	if (!['objects', 'references'].includes(entity)) {
		throw new Error(`Unsupported media import entity: ${entity}`);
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
			phase: 'record-start',
			recordId: assignment.recordId,
			recordTitle: assignment.recordTitle,
			completedFiles,
			totalFiles,
			currentFileName: null
		});

		const storedMedia = await processAndStoreImages(assignment.files, {
			projectId,
			entity,
			recordId: assignment.recordId,
			startIndex: Array.isArray(assignment.currentMedia) ? assignment.currentMedia.length : 0,
			onFileStored: ({ file }) => {
				completedFiles += 1;
				onProgress?.({
					phase: 'file-stored',
					recordId: assignment.recordId,
					recordTitle: assignment.recordTitle,
					completedFiles,
					totalFiles,
					currentFileName: file.name
				});
			}
		});

		const nextMedia = mergeMediaEntries(assignment.currentMedia ?? [], storedMedia);
		const result = await wrapDbCall(async () =>
			updateRecord(entity, assignment.recordId, {
				media: nextMedia,
				updatedAt: now()
			})
		);

		if (result.error) {
			throw new Error(result.error);
		}

		imported.push({
			recordId: assignment.recordId,
			recordTitle: assignment.recordTitle,
			count: storedMedia.length,
			storedPaths: storedMedia
		});
	}

	onProgress?.({
		phase: 'complete',
		completedFiles,
		totalFiles,
		currentFileName: null,
			recordId: null,
			recordTitle: null
	});

	return imported;
}

export async function importObjectMediaRecords(projectId, assignments, options = {}) {
	return importEntityMediaRecords(
		projectId,
		'objects',
		assignments.map((assignment) => ({
			recordId: assignment.objectId,
			recordTitle: assignment.objectTitle,
			currentMedia: assignment.currentMedia,
			files: assignment.files
		})),
		options
	);
}

import {
	createRecords as createDbRecords,
	updateRecord,
	deleteRecord,
	getNextObjectEventSortOrder
} from '$lib/db/queries.js';
import { wrapDbCall } from '$lib/utils/db-utils.js';

export async function createObjectEventLink(values) {
	const timestamp = now();
	const actorRoleValues = normalizeObjectEventActorRoleValues(values);
	const objectId = normalizeOptionalValue(values.objectId);
	const sortOrder = objectId
		? await wrapDbCall(async () => getNextObjectEventSortOrder(values.projectId, objectId))
		: { data: 0, error: null };

	if (sortOrder?.error) {
		throw new Error(sortOrder.error);
	}

	const payload = {
		id: crypto.randomUUID(),
		projectId: values.projectId,
		objectId,
		eventId: values.eventId,
		...actorRoleValues,
		referenceIds: normalizeIdArray(values.referenceIds),
		sortOrder: sortOrder?.data ?? 0,
		notes: normalizeOptionalValue(values.notes),
		createdAt: timestamp,
		updatedAt: timestamp
	};

	if (!payload.objectId) {
		throw new Error('An object is required.');
	}

	const result = await createObjectEvent(payload);

	if (result.error) {
		throw new Error(result.error);
	}

	return result.data;
}

export async function updateObjectEventLink(id, values) {
	const actorRoleValues = normalizeObjectEventActorRoleValues(values);
	const payload = {
		objectId: normalizeOptionalValue(values.objectId),
		eventId: values.eventId,
		...actorRoleValues,
		referenceIds: normalizeIdArray(values.referenceIds),
		notes: normalizeOptionalValue(values.notes),
		updatedAt: now()
	};

	if (!payload.objectId) {
		throw new Error('An object is required.');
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
		const storedMedia = await processAndStoreImages(files, {
			projectId,
			entity,
			recordId: id,
			startIndex: Array.isArray(payload.media) ? payload.media.length : 0
		});

		if ('media' in payload || config.fields.some((field) => field.name === 'media')) {
			payload.media = mergeMediaEntries(payload.media || [], storedMedia);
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

export async function deleteEntityRecords(entity, ids) {
	const uniqueIds = Array.from(new Set((ids ?? []).filter(Boolean)));
	const deleted = [];

	for (const id of uniqueIds) {
		const result = await wrapDbCall(async () => deleteRecord(entity, id));

		if (result.error) {
			if (deleted.length) {
				throw new Error(`Deleted ${deleted.length} records before the operation failed. ${result.error}`);
			}

			throw new Error(result.error);
		}

		deleted.push(result.data);
	}

	return deleted;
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

export async function reorderObjectEventLinks(objectId, orderedLinkIds) {
	const linkIds = Array.from(new Set((orderedLinkIds ?? []).filter(Boolean)));

	if (!objectId) {
		throw new Error('An object is required to reorder linked events.');
	}

	for (const [index, linkId] of linkIds.entries()) {
		const result = await wrapDbCall(async () =>
			updateRecord('object-events', linkId, {
				sortOrder: index,
				updatedAt: now()
			})
		);

		if (result.error) {
			throw new Error(result.error);
		}
	}

	return linkIds;
}
