// Generic entity lifecycle: create, update, delete, bulk delete for any
// top-level entity. Walks `ENTITY_CONFIG.fields` to normalize the input
// shape, processes file uploads through the asset pipeline, and dispatches
// directly to `$lib/db/queries.js` — bypassing the api/ wrappers, since
// queries functions already throw on failure and return data directly.
//
// This is the single place where the "generic by config" entity write path
// lives. Object-event links have their own dedicated module (`api/object-events.js`)
// because they are a join, not a top-level entity.

import { getEntityConfig } from '$lib/config/entities.js';
import { assertValidEntityForm } from '$lib/entities/validation.js';

import {
	mergeMediaEntries,
	processAndStoreImages
} from '$lib/services/assets.js';
import { removeProjectAssets } from '$lib/services/assets.js';

import { normalizeFieldValue, now } from '$lib/utils/payload.js';

import {
	createRecord,
	createRecords,
	deleteRecord,
	updateRecord
} from '$lib/db/queries.js';

import { wrapDbCall } from './result.js';

function buildEntityPayload(config, values, files) {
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

	return { payload, projectId, recordId };
}

function applyMediaIfNeeded(payload, config, storedMedia) {
	if ('media' in payload || config.fields.some((field) => field.name === 'media')) {
		payload.media = storedMedia;
	}
}

export function createEntity(entity, values, files = []) {
	return wrapDbCall(async () => {
		const config = getEntityConfig(entity);

		if (!config) {
			throw new Error(`Unsupported entity: ${entity}`);
		}

		assertValidEntityForm(entity, values, config);

		const { payload, projectId, recordId } = buildEntityPayload(config, values, files);

		if (files.length && projectId) {
			const storedMedia = await processAndStoreImages(files, {
				projectId,
				entity,
				recordId
			});

			applyMediaIfNeeded(payload, config, storedMedia);
		}

		return createRecord(entity, payload);
	});
}

export function updateEntity(entity, id, values, files = []) {
	return wrapDbCall(async () => {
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

			applyMediaIfNeeded(payload, config, storedMedia);
			if (Array.isArray(payload.media) && storedMedia.length) {
				payload.media = mergeMediaEntries(payload.media, storedMedia);
			}
		}

		return updateRecord(entity, id, payload);
	});
}

export function deleteEntity(entity, id) {
	return wrapDbCall(async () => {
		await deleteRecord(entity, id);
	});
}

export function deleteEntities(entity, ids) {
	return wrapDbCall(async () => {
		const uniqueIds = Array.from(new Set((ids ?? []).filter(Boolean)));

		for (const id of uniqueIds) {
			await deleteRecord(entity, id);
		}
	});
}

// Project deletion is special: it must wipe the OPFS folder at
// `/projects/{id}` before deleting the `projects` row, because the DB
// cascade only handles rows. Lives here next to the other entity lifecycle
// operations because that's its conceptual home.
export function deleteProject(id) {
	return wrapDbCall(async () => {
		await removeProjectAssets(id);
		await deleteRecord('projects', id);
	});
}
