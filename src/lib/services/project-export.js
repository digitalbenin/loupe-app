import JSZip from 'jszip';

import { getProject, queryProjectObjectsWithEvents, listEntityRecords } from '$lib/api/projects.js';
import { listAllObjectEventRecords } from '$lib/api/object-events.js';
import { readAsset, normalizeMediaEntries } from '$lib/services/assets.js';

const MULTI_VALUE_SEPARATOR = '|';
const MEDIA_RELATED_FIELDS = new Set(['media', 'importMedia']);
const INTERNAL_ID_EXPORT_FIELDS = new Set([
	'id',
	'projectId',
	'ownerId',
	'objectId',
	'eventId',
	'sourceActorIds',
	'targetActorIds',
	'intermediateActorIds',
	'referenceIds',
	'sortOrder'
]);
const INTERNAL_METADATA_EXPORT_FIELDS = new Set([
	'createdAt',
	'updatedAt',
	'dateFilterStart',
	'dateFilterEnd'
]);
const CSV_TABLE_ENTITIES = ['objects', 'actors', 'events', 'references', 'object-events'];

export const PROJECT_EXPORT_FORMATS = [
	{
		key: 'flat-csv',
		label: 'CSV',
		icon: 'table',
		description:
			'Exports one CSV where each row is an object-event relation with object, event, and relation fields flattened together.'
	},
	{
		key: 'zip-csv',
		label: 'ZIP',
		icon: 'file-earmark-zip',
		description:
			'Exports one ZIP archive containing separate CSV tables for objects, actors, events, references, and object-event relations.'
	},
	{
		key: 'objects-json',
		label: 'JSON',
		icon: 'braces',
		description:
			'Exports one JSON array where each item is an object with its owner, linked events, linked actors, and linked references.'
	}
];

const ZIP_FILE_NAMES = {
	objects: 'objects.csv',
	actors: 'actors.csv',
	events: 'events.csv',
	references: 'references.csv',
	'object-events': 'object-event-relations.csv'
};

import { sanitizeFileNameSegment } from './project-backup.js';

function nowDateStamp() {
	return new Date().toISOString().slice(0, 10);
}

function deepClone(value) {
	return structuredClone(value);
}

function stripMediaFields(value) {
	if (Array.isArray(value)) {
		return value.map((entry) => stripMediaFields(entry));
	}

	if (!value || typeof value !== 'object') {
		return value;
	}

	const result = {};

	for (const [key, entryValue] of Object.entries(value)) {
		if (MEDIA_RELATED_FIELDS.has(key)) {
			continue;
		}

		result[key] = stripMediaFields(entryValue);
	}

	return result;
}

function sanitizeSourceRow(row) {
	return stripMediaFields(deepClone(row));
}

function buildRowMap(rows) {
	return new Map(rows.map((row) => [row.id, row]));
}

function stripExportFields(value, options = {}) {
	const { allowedInternalFields = new Set() } = options;

	if (Array.isArray(value)) {
		return value.map((entry) => stripExportFields(entry, options));
	}

	if (!value || typeof value !== 'object') {
		return value;
	}

	const result = {};

	for (const [key, entryValue] of Object.entries(value)) {
		if (
			MEDIA_RELATED_FIELDS.has(key)
			|| INTERNAL_METADATA_EXPORT_FIELDS.has(key)
			|| (INTERNAL_ID_EXPORT_FIELDS.has(key) && !allowedInternalFields.has(key))
		) {
			continue;
		}

		result[key] = stripExportFields(entryValue, options);
	}

	return result;
}

function projectActorRow(actorRow, options = {}) {
	return stripExportFields(actorRow ?? {}, options);
}

function projectEventRow(eventRow, options = {}) {
	return stripExportFields(eventRow ?? {}, options);
}

function projectReferenceRow(referenceRow, options = {}) {
	return stripExportFields(referenceRow ?? {}, options);
}

function projectObjectRow(objectRow, actorMap, options = {}) {
	const owner = objectRow?.ownerId ? actorMap.get(objectRow.ownerId) ?? null : null;

	return stripExportFields({
		...(objectRow ?? {}),
		ownerName: owner?.name ?? ''
	}, options);
}

function projectRelationRow(relationRow, maps, options = {}) {
	const sourceActorIds = normalizeIdList(relationRow?.sourceActorIds);
	const targetActorIds = normalizeIdList(relationRow?.targetActorIds);
	const intermediateActorIds = normalizeIdList(relationRow?.intermediateActorIds);
	const referenceIds = normalizeIdList(relationRow?.referenceIds);

	return stripExportFields({
		...(relationRow ?? {}),
		objectTitle: maps.objects.get(relationRow?.objectId)?.title ?? '',
		eventTitle: maps.events.get(relationRow?.eventId)?.title ?? '',
		sourceActorNames: sourceActorIds
			.map((actorId) => maps.actors.get(actorId)?.name ?? actorId)
			.join(MULTI_VALUE_SEPARATOR),
		targetActorNames: targetActorIds
			.map((actorId) => maps.actors.get(actorId)?.name ?? actorId)
			.join(MULTI_VALUE_SEPARATOR),
		intermediateActorNames: intermediateActorIds
			.map((actorId) => maps.actors.get(actorId)?.name ?? actorId)
			.join(MULTI_VALUE_SEPARATOR),
		referenceTitles: referenceIds
			.map((referenceId) => maps.references.get(referenceId)?.title ?? referenceId)
			.join(MULTI_VALUE_SEPARATOR)
	}, options);
}

function buildExportMaps(exportRows) {
	return {
		actors: buildRowMap(exportRows.actors),
		objects: buildRowMap(exportRows.objects),
		events: buildRowMap(exportRows.events),
		references: buildRowMap(exportRows.references)
	};
}

function buildZipTableRows(exportRows) {
	const maps = buildExportMaps(exportRows);
	const objectExportOptions = { allowedInternalFields: new Set(['id', 'ownerId']) };
	const entityExportOptions = { allowedInternalFields: new Set(['id']) };
	const relationExportOptions = {
		allowedInternalFields: new Set([
			'objectId',
			'eventId',
			'sourceActorIds',
			'targetActorIds',
			'intermediateActorIds',
			'referenceIds',
			'sortOrder'
		])
	};

	return {
		objects: exportRows.objects.map((row) => projectObjectRow(row, maps.actors, objectExportOptions)),
		actors: exportRows.actors.map((row) => projectActorRow(row, entityExportOptions)),
		events: exportRows.events.map((row) => projectEventRow(row, entityExportOptions)),
		references: exportRows.references.map((row) => projectReferenceRow(row, entityExportOptions)),
		objectEvents: exportRows.objectEvents.map((row) => projectRelationRow(row, maps, relationExportOptions))
	};
}

function normalizeIdList(value) {
	if (!Array.isArray(value)) {
		return [];
	}

	return value.map((entry) => String(entry ?? '').trim()).filter(Boolean);
}

function compareRelationRows(left, right) {
	const leftObjectId = String(left?.objectId ?? '');
	const rightObjectId = String(right?.objectId ?? '');

	if (leftObjectId !== rightObjectId) {
		return leftObjectId.localeCompare(rightObjectId);
	}

	const leftSortOrder = Number.isFinite(Number(left?.sortOrder)) ? Number(left.sortOrder) : Number.MAX_SAFE_INTEGER;
	const rightSortOrder = Number.isFinite(Number(right?.sortOrder))
		? Number(right.sortOrder)
		: Number.MAX_SAFE_INTEGER;

	if (leftSortOrder !== rightSortOrder) {
		return leftSortOrder - rightSortOrder;
	}

	const leftCreatedAt = String(left?.createdAt ?? '');
	const rightCreatedAt = String(right?.createdAt ?? '');

	if (leftCreatedAt !== rightCreatedAt) {
		return leftCreatedAt.localeCompare(rightCreatedAt);
	}

	return String(left?.id ?? '').localeCompare(String(right?.id ?? ''));
}

function formatObjectEntries(value) {
	return Object.entries(value)
		.map(([key, entryValue]) => {
			const normalizedValue = formatPlainValue(entryValue);
			return normalizedValue ? `${key}:${normalizedValue}` : key;
		})
		.filter(Boolean)
		.join(MULTI_VALUE_SEPARATOR);
}

function formatPlainValue(value) {
	if (value == null) {
		return '';
	}

	if (Array.isArray(value)) {
		return value.map((entry) => formatPlainValue(entry)).filter(Boolean).join(MULTI_VALUE_SEPARATOR);
	}

	if (typeof value === 'object') {
		return formatObjectEntries(value);
	}

	return String(value);
}

function escapeCsvCell(value) {
	const normalized = String(value ?? '');

	if (!/[",\n\r]/.test(normalized)) {
		return normalized;
	}

	return `"${normalized.replace(/"/g, '""')}"`;
}

function buildCsvColumns(rows) {
	const columns = [];
	const seen = new Set();

	for (const row of rows) {
		for (const key of Object.keys(row)) {
			if (seen.has(key)) {
				continue;
			}

			seen.add(key);
			columns.push(key);
		}
	}

	return columns;
}

function buildCsv(rows) {
	if (!Array.isArray(rows) || rows.length === 0) {
		return '';
	}

	const columns = buildCsvColumns(rows);
	const header = columns.map((column) => escapeCsvCell(column)).join(',');
	const body = rows.map((row) =>
		columns
			.map((column) => escapeCsvCell(formatPlainValue(row[column])))
			.join(',')
	);

	return [header, ...body].join('\n');
}

function triggerDownload(blob, fileName) {
	const objectUrl = URL.createObjectURL(blob);
	const link = document.createElement('a');

	link.href = objectUrl;
	link.download = fileName;
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}

function buildExportBaseName(projectTitle) {
	return `${sanitizeFileNameSegment(projectTitle)}-${nowDateStamp()}`;
}

function normalizeFilterArray(values) {
	if (!Array.isArray(values)) {
		return [];
	}

	return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
}

function normalizeOrderedFilterArray(values) {
	if (!Array.isArray(values)) {
		return [];
	}

	return values.map((value) => String(value ?? '').trim());
}

function normalizeExportFilters(filters = {}) {
	return {
		objectIds: normalizeFilterArray(filters.objectIds),
		ownerIds: normalizeFilterArray(filters.ownerIds),
		eventTypes: normalizeFilterArray(filters.eventTypes),
		eventDateFrom: String(filters.eventDateFrom ?? '').trim(),
		eventDateTo: String(filters.eventDateTo ?? '').trim(),
		actorIds: normalizeFilterArray(filters.actorIds),
		actorRoles: normalizeFilterArray(filters.actorRoles),
		searchFields: normalizeOrderedFilterArray(filters.searchFields),
		searchTerms: normalizeOrderedFilterArray(filters.searchTerms)
	};
}

function hasActiveExportFilters(filters = {}) {
	const normalized = normalizeExportFilters(filters);

	return (
		normalized.objectIds.length > 0
		|| normalized.ownerIds.length > 0
		|| normalized.eventTypes.length > 0
		|| Boolean(normalized.eventDateFrom)
		|| Boolean(normalized.eventDateTo)
		|| normalized.actorIds.length > 0
		|| normalized.actorRoles.length > 0
		|| normalized.searchTerms.some(Boolean)
	);
}

function collectFilteredExportIds(objectRows, relationRows) {
	const actorIds = new Set();
	const eventIds = new Set();
	const referenceIds = new Set();

	for (const objectRow of objectRows) {
		const ownerId = String(objectRow.ownerId ?? '').trim();
		if (ownerId) {
			actorIds.add(ownerId);
		}
	}

	for (const relationRow of relationRows) {
		const eventId = String(relationRow.eventId ?? '').trim();
		if (eventId) {
			eventIds.add(eventId);
		}

		for (const actorId of normalizeIdList(relationRow.sourceActorIds)) {
			actorIds.add(actorId);
		}

		for (const actorId of normalizeIdList(relationRow.targetActorIds)) {
			actorIds.add(actorId);
		}

		for (const actorId of normalizeIdList(relationRow.intermediateActorIds)) {
			actorIds.add(actorId);
		}

		for (const referenceId of normalizeIdList(relationRow.referenceIds)) {
			referenceIds.add(referenceId);
		}
	}

	return { actorIds, eventIds, referenceIds };
}

async function loadProjectExportRows(projectId, filters = {}) {
	const normalizedFilters = normalizeExportFilters(filters);

	if (hasActiveExportFilters(normalizedFilters)) {
		const [projectResult, actorResult, eventResult, referenceResult, filteredObjectsWithEvents] = await Promise.all([
			getProject(projectId),
			listEntityRecords('actors', projectId),
			listEntityRecords('events', projectId),
			listEntityRecords('references', projectId),
			queryProjectObjectsWithEvents(projectId, normalizedFilters)
		]);

		const projectRow = projectResult.data;
		if (!projectRow) {
			throw new Error('Project not found.');
		}

		const actorRows = actorResult.data ?? [];
		const eventRows = eventResult.data ?? [];
		const referenceRows = referenceResult.data ?? [];

		const filteredObjectRows = (filteredObjectsWithEvents.data ?? []).map(({ linkedEvents, ...objectRow }) =>
			sanitizeSourceRow(objectRow)
		);
		const filteredRelationRows = (filteredObjectsWithEvents.data ?? [])
			.flatMap((objectRow) => objectRow.linkedEvents ?? [])
			.map((row) => sanitizeSourceRow(row))
			.sort(compareRelationRows);
		const selectedIds = collectFilteredExportIds(filteredObjectRows, filteredRelationRows);

		return {
			project: sanitizeSourceRow(projectRow),
			actors: actorRows
				.filter((row) => selectedIds.actorIds.has(String(row.id ?? '').trim()))
				.map((row) => sanitizeSourceRow(row)),
			objects: filteredObjectRows,
			events: eventRows
				.filter((row) => selectedIds.eventIds.has(String(row.id ?? '').trim()))
				.map((row) => sanitizeSourceRow(row)),
			references: referenceRows
				.filter((row) => selectedIds.referenceIds.has(String(row.id ?? '').trim()))
				.map((row) => sanitizeSourceRow(row)),
			objectEvents: filteredRelationRows
		};
	}

	const [projectResult, actorResult, objectResult, eventResult, referenceResult, objectEventResult] = await Promise.all([
		getProject(projectId),
		listEntityRecords('actors', projectId),
		listEntityRecords('objects', projectId),
		listEntityRecords('events', projectId),
		listEntityRecords('references', projectId),
		listAllObjectEventRecords(projectId)
	]);

	const projectRow = projectResult.data;
	if (!projectRow) {
		throw new Error('Project not found.');
	}

	const actorRows = actorResult.data ?? [];
	const objectRows = objectResult.data ?? [];
	const eventRows = eventResult.data ?? [];
	const referenceRows = referenceResult.data ?? [];
	const objectEventRows = objectEventResult.data ?? [];

	return {
		project: sanitizeSourceRow(projectRow),
		actors: actorRows.map((row) => sanitizeSourceRow(row)),
		objects: objectRows.map((row) => sanitizeSourceRow(row)),
		events: eventRows.map((row) => sanitizeSourceRow(row)),
		references: referenceRows.map((row) => sanitizeSourceRow(row)),
		objectEvents: objectEventRows.map((row) => sanitizeSourceRow(row)).sort(compareRelationRows)
	};
}

function buildFlatRelationCsvRows(exportRows) {
	const maps = buildExportMaps(exportRows);

	return exportRows.objectEvents.map((relationRow) => {
		const objectRow = projectObjectRow(maps.objects.get(relationRow.objectId) ?? {}, maps.actors);
		const eventRow = projectEventRow(maps.events.get(relationRow.eventId) ?? {});
		const relationExportRow = projectRelationRow(relationRow, maps);

		return {
			...Object.fromEntries(
				Object.entries(objectRow).map(([key, value]) => [`object.${key}`, value])
			),
			...Object.fromEntries(
				Object.entries(eventRow).map(([key, value]) => [`event.${key}`, value])
			),
			...Object.fromEntries(
				Object.entries(relationExportRow)
					.filter(([key]) => key !== 'objectTitle' && key !== 'eventTitle')
					.map(([key, value]) => [`relation.${key}`, value])
			)
		};
	});
}

function buildObjectExportJson(exportRows) {
	const maps = buildExportMaps(exportRows);
	const relationsByObjectId = new Map();

	for (const relationRow of exportRows.objectEvents) {
		if (!relationsByObjectId.has(relationRow.objectId)) {
			relationsByObjectId.set(relationRow.objectId, []);
		}

		relationsByObjectId.get(relationRow.objectId).push(relationRow);
	}

	return exportRows.objects.map((objectRow) => {
		const owner = objectRow.ownerId ? projectActorRow(maps.actors.get(objectRow.ownerId) ?? {}) : null;
		const linkedEvents = (relationsByObjectId.get(objectRow.id) ?? []).map((relationRow) => ({
			relation: projectRelationRow(relationRow, maps),
			event: projectEventRow(maps.events.get(relationRow.eventId) ?? {}),
			sourceActors: normalizeIdList(relationRow.sourceActorIds).map(
				(actorId) => projectActorRow(maps.actors.get(actorId) ?? {})
			),
			targetActors: normalizeIdList(relationRow.targetActorIds).map(
				(actorId) => projectActorRow(maps.actors.get(actorId) ?? {})
			),
			intermediateActors: normalizeIdList(relationRow.intermediateActorIds).map(
				(actorId) => projectActorRow(maps.actors.get(actorId) ?? {})
			),
			references: normalizeIdList(relationRow.referenceIds).map(
				(referenceId) => projectReferenceRow(maps.references.get(referenceId) ?? {})
			)
		}));

		return {
			...projectObjectRow(objectRow, maps.actors),
			owner,
			linkedEvents
		};
	});
}

async function downloadFlatCsvExport(exportRows) {
	const fileName = `${buildExportBaseName(exportRows.project.title)}-object-event-relations.csv`;
	const csvSource = buildCsv(buildFlatRelationCsvRows(exportRows));
	const blob = new Blob([csvSource], { type: 'text/csv;charset=utf-8' });

	triggerDownload(blob, fileName);

	return {
		fileName,
		message: 'CSV export complete.'
	};
}

async function downloadZipCsvExport(exportRows, { projectId, includeMedia } = {}) {
	const zip = new JSZip();
	const zipTableRows = buildZipTableRows(exportRows);

	for (const entity of CSV_TABLE_ENTITIES) {
		const key = entity === 'object-events' ? 'objectEvents' : entity;
		const rows = zipTableRows[key] ?? [];
		zip.file(ZIP_FILE_NAMES[entity], buildCsv(rows));
	}

	if (includeMedia && projectId) {
		await addProjectMediaToZip(zip, projectId);
	}

	const fileName = `${buildExportBaseName(exportRows.project.title)}-csv-export.zip`;
	const blob = await zip.generateAsync({ type: 'blob' });

	triggerDownload(blob, fileName);

	return {
		fileName,
		message: 'ZIP export complete.'
	};
}

async function addProjectMediaToZip(zip, projectId) {
	const [objectsResult, referencesResult] = await Promise.all([
		listEntityRecords('objects', projectId),
		listEntityRecords('references', projectId)
	]);

	const objects = objectsResult.data ?? [];
	const references = referencesResult.data ?? [];

	const mediaEntries = [
		...objects.flatMap((obj) => normalizeMediaEntries(obj.media)),
		...references.flatMap((ref) => normalizeMediaEntries(ref.media))
	].filter((entry) => !entry.remote);

	const processed = new Set();

	for (const entry of mediaEntries) {
		// Skip duplicates and non-AVIF local media
		if (!entry.url.endsWith('.avif') || processed.has(entry.url)) {
			continue;
		}
		processed.add(entry.url);

		try {
			const buffer = await readAsset(entry.url);
			const zipPath = `assets${entry.url.replace(`/projects/${projectId}`, '')}`;
			zip.file(zipPath, buffer);
		} catch {
			// Silently skip files that can't be read
		}
	}
}

async function downloadObjectsJsonExport(exportRows) {
	const fileName = `${buildExportBaseName(exportRows.project.title)}-objects.json`;
	const blob = new Blob([JSON.stringify(buildObjectExportJson(exportRows), null, 2)], {
		type: 'application/json'
	});

	triggerDownload(blob, fileName);

	return {
		fileName,
		message: 'JSON export complete.'
	};
}

export async function downloadProjectExport(projectId, formatKey, filters = {}, includeMedia = false) {
	const exportRows = await loadProjectExportRows(projectId, filters);

	if (formatKey === 'flat-csv') {
		return downloadFlatCsvExport(exportRows);
	}

	if (formatKey === 'zip-csv') {
		return downloadZipCsvExport(exportRows, { projectId, includeMedia });
	}

	if (formatKey === 'objects-json') {
		return downloadObjectsJsonExport(exportRows);
	}

	throw new Error('Choose a valid export format before continuing.');
}