import { asc, eq } from 'drizzle-orm';

import { getClient, getDb } from '$lib/db/client.js';
import { actors, events, objectEvents, objects, projects, references } from '$lib/db/schema.js';
import { ensureProjectAssetsRoot } from '$lib/utils/assets.js';
import { getExportableMediaEntries, normalizeMediaEntries } from '$lib/utils/assets.js';

const PROJECT_BACKUP_FORMAT = 'db-provenance-tool/project-backup';
const PROJECT_BACKUP_VERSION = 1;
const PROJECT_IMPORT_CHUNK_SIZE = 100;
const PROJECT_IMPORT_PREPARATION_PERCENT = 35;

const PROJECT_IMPORT_ENTITY_LABELS = {
	project: 'Creating project',
	actors: 'Importing actors',
	events: 'Importing events',
	references: 'Importing references',
	objects: 'Importing objects',
	objectEvents: 'Importing event links'
};

function now() {
	return new Date().toISOString();
}

function isRecord(value) {
	return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeFileNameSegment(value) {
	const normalized = String(value ?? '')
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');

	return normalized || 'project';
}

function buildBackupFileName(projectTitle) {
	const dateStamp = now().slice(0, 10);
	return `${sanitizeFileNameSegment(projectTitle)}-${dateStamp}-backup.json`;
}

function cloneRow(row) {
	return JSON.parse(JSON.stringify(row));
}

function createIdMap(rows) {
	return new Map(rows.map((row) => [row.id, crypto.randomUUID()]));
}

function getMappedId(idMap, sourceId, label) {
	const nextId = idMap.get(sourceId);

	if (!nextId) {
		throw new Error(`Backup data references a missing ${label}.`);
	}

	return nextId;
}

function getMappedOptionalId(idMap, sourceId, label) {
	if (!sourceId) {
		return null;
	}

	return getMappedId(idMap, sourceId, label);
}

function getMappedIdList(idMap, sourceIds, label) {
	if (sourceIds == null) {
		return [];
	}

	if (!Array.isArray(sourceIds)) {
		throw new Error(`Backup field ${label} must be an array.`);
	}

	return sourceIds.map((sourceId) => getMappedId(idMap, sourceId, label));
}

function normalizeTimestamp(value, fallback) {
	const normalized = typeof value === 'string' ? value.trim() : '';
	return normalized || fallback;
}

function normalizeOptionalString(value) {
	if (value == null) {
		return null;
	}

	return typeof value === 'string' ? value : String(value);
}

function emitImportProgress(onProgress, payload) {
	onProgress?.(payload);
}

function assertBackupShape(backup) {
	if (!isRecord(backup)) {
		throw new Error('Backup file must contain a JSON object.');
	}

	if (backup.format !== PROJECT_BACKUP_FORMAT) {
		throw new Error('This file is not a supported project backup.');
	}

	if (backup.version !== PROJECT_BACKUP_VERSION) {
		throw new Error(`Unsupported project backup version: ${backup.version}.`);
	}

	if (!isRecord(backup.project)) {
		throw new Error('Backup file is missing the project details.');
	}

	if (typeof backup.project.title !== 'string' || !backup.project.title.trim()) {
		throw new Error('Backup project title is missing.');
	}

	if (!isRecord(backup.data)) {
		throw new Error('Backup file is missing the project records.');
	}

	for (const key of ['actors', 'objects', 'events', 'references', 'objectEvents']) {
		if (!Array.isArray(backup.data[key])) {
			throw new Error(`Backup section ${key} is missing or invalid.`);
		}

		for (const row of backup.data[key]) {
			if (!isRecord(row) || typeof row.id !== 'string' || !row.id.trim()) {
				throw new Error(`Backup section ${key} contains an invalid record.`);
			}
		}
	}

	return backup;
}

function buildExportPayload(projectRow, dataRows) {
	const projectBackup = cloneRow(projectRow);

	return {
		format: PROJECT_BACKUP_FORMAT,
		version: PROJECT_BACKUP_VERSION,
		exportedAt: now(),
		includesAssets: false,
		project: projectBackup,
		data: {
			actors: dataRows.actors.map((row) => cloneRow(row)),
			objects: dataRows.objects.map((row) => {
				const rest = cloneRow(row);
				rest.media = getExportableMediaEntries(row.media);
				return rest;
			}),
			events: dataRows.events.map((row) => cloneRow(row)),
			references: dataRows.references.map((row) => {
				const rest = cloneRow(row);
				rest.media = getExportableMediaEntries(row.media);
				return rest;
			}),
			objectEvents: dataRows.objectEvents.map((row) => cloneRow(row))
		}
	};
}

async function getProjectBackupRows(projectId) {
	const db = await getDb();
	const [projectRows, actorRows, objectRows, eventRows, referenceRows, objectEventRows] =
		await Promise.all([
			db.select().from(projects).where(eq(projects.id, projectId)).limit(1),
			db
				.select()
				.from(actors)
				.where(eq(actors.projectId, projectId))
				.orderBy(asc(actors.createdAt), asc(actors.id)),
			db
				.select()
				.from(objects)
				.where(eq(objects.projectId, projectId))
				.orderBy(asc(objects.createdAt), asc(objects.id)),
			db
				.select()
				.from(events)
				.where(eq(events.projectId, projectId))
				.orderBy(asc(events.createdAt), asc(events.id)),
			db
				.select()
				.from(references)
				.where(eq(references.projectId, projectId))
				.orderBy(asc(references.createdAt), asc(references.id)),
			db
				.select()
				.from(objectEvents)
				.where(eq(objectEvents.projectId, projectId))
				.orderBy(
					asc(objectEvents.objectId),
					asc(objectEvents.sortOrder),
					asc(objectEvents.createdAt),
					asc(objectEvents.id)
				)
		]);

	const [projectRow] = projectRows;

	if (!projectRow) {
		throw new Error('Project not found.');
	}

	return {
		project: projectRow,
		actors: actorRows,
		objects: objectRows,
		events: eventRows,
		references: referenceRows,
		objectEvents: objectEventRows
	};
}

function buildImportedProjectRow(backupProject) {
	const timestamp = now();

	return {
		id: crypto.randomUUID(),
		title: backupProject.title.trim(),
		description: normalizeOptionalString(backupProject.description),
		createdAt: normalizeTimestamp(backupProject.createdAt, timestamp),
		updatedAt: normalizeTimestamp(backupProject.updatedAt, timestamp)
	};
}

function buildImportedRows(backup) {
	const projectRow = buildImportedProjectRow(backup.project);
	const actorIdMap = createIdMap(backup.data.actors);
	const objectIdMap = createIdMap(backup.data.objects);
	const eventIdMap = createIdMap(backup.data.events);
	const referenceIdMap = createIdMap(backup.data.references);
	const objectEventIdMap = createIdMap(backup.data.objectEvents);

	return {
		project: projectRow,
		actors: backup.data.actors.map((row) => ({
			...cloneRow(row),
			id: getMappedId(actorIdMap, row.id, 'actor'),
			projectId: projectRow.id
		})),
		objects: backup.data.objects.map((row) => ({
			...cloneRow(row),
			id: getMappedId(objectIdMap, row.id, 'object'),
			projectId: projectRow.id,
			ownerId: getMappedOptionalId(actorIdMap, row.ownerId, 'object owner'),
			media: normalizeMediaEntries(row.media)
		})),
		events: backup.data.events.map((row) => ({
			...cloneRow(row),
			id: getMappedId(eventIdMap, row.id, 'event'),
			projectId: projectRow.id
		})),
		references: backup.data.references.map((row) => ({
			...cloneRow(row),
			id: getMappedId(referenceIdMap, row.id, 'reference'),
			projectId: projectRow.id,
			media: normalizeMediaEntries(row.media)
		})),
		objectEvents: backup.data.objectEvents.map((row) => ({
			...cloneRow(row),
			id: getMappedId(objectEventIdMap, row.id, 'object event link'),
			projectId: projectRow.id,
			objectId: getMappedId(objectIdMap, row.objectId, 'linked object'),
			eventId: getMappedId(eventIdMap, row.eventId, 'linked event'),
			sourceActorIds: getMappedIdList(actorIdMap, row.sourceActorIds, 'source actor'),
			targetActorIds: getMappedIdList(actorIdMap, row.targetActorIds, 'target actor'),
			intermediateActorIds: getMappedIdList(
				actorIdMap,
				row.intermediateActorIds,
				'intermediate actor'
			),
			referenceIds: getMappedIdList(referenceIdMap, row.referenceIds, 'reference')
		}))
	};
}

function createImportPlan(importRows) {
	return [
		{ key: 'project', rows: [importRows.project] },
		{ key: 'actors', rows: importRows.actors },
		{ key: 'events', rows: importRows.events },
		{ key: 'references', rows: importRows.references },
		{ key: 'objects', rows: importRows.objects },
		{ key: 'objectEvents', rows: importRows.objectEvents }
	]
		.map((entry) => ({
			...entry,
			rowCount: Array.isArray(entry.rows) ? entry.rows.length : 0,
			chunkCount: Array.isArray(entry.rows)
				? Math.max(1, Math.ceil(entry.rows.length / PROJECT_IMPORT_CHUNK_SIZE))
				: 0,
			label: PROJECT_IMPORT_ENTITY_LABELS[entry.key] ?? 'Importing records'
		}))
		.filter((entry) => entry.rowCount > 0);
}

function getChunkProgressPercent(completedChunks, totalChunks) {
	if (!totalChunks) {
		return 100;
	}

	return Math.round(
		PROJECT_IMPORT_PREPARATION_PERCENT +
			(completedChunks / totalChunks) * (100 - PROJECT_IMPORT_PREPARATION_PERCENT)
	);
}

async function insertImportedRows(importRows, options = {}) {
	const client = await getClient();
	const db = await getDb();
	const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
	const importPlan = createImportPlan(importRows);
	const totalChunks = importPlan.reduce((sum, entry) => sum + entry.chunkCount, 0);
	let completedChunks = 0;

	await client.exec('BEGIN');

	try {
		for (const step of importPlan) {
			if (step.key === 'project') {
				await ensureProjectAssetsRoot(importRows.project.id);
			}

			emitImportProgress(onProgress, {
				phase: step.key,
				label: step.label,
				detail: `${step.rowCount} ${step.key === 'project' ? 'record' : 'records'}`,
				percent: getChunkProgressPercent(completedChunks, totalChunks),
				completedChunks,
				totalChunks,
				completedRows: 0,
				totalRows: step.rowCount
			});

			completedChunks += await insertRowsInChunks(db, step, {
				onProgress: ({ completedRows, chunkIndex, totalStepChunks }) => {
					emitImportProgress(onProgress, {
						phase: step.key,
						label: step.label,
						detail: `${completedRows} / ${step.rowCount} records`,
						percent: getChunkProgressPercent(completedChunks + chunkIndex, totalChunks),
						completedChunks: completedChunks + chunkIndex,
						totalChunks,
						completedRows,
						totalRows: step.rowCount,
						stepChunkIndex: chunkIndex,
						totalStepChunks
					});
				}
			});
		}

		await client.exec('COMMIT');

		emitImportProgress(onProgress, {
			phase: 'complete',
			label: 'Project import complete',
			detail: importRows.project.title,
			percent: 100,
			completedChunks: totalChunks,
			totalChunks,
			completedRows: 0,
			totalRows: 0
		});
	} catch (error) {
		try {
			await client.exec('ROLLBACK');
		} catch {
			// Ignore rollback failures and surface the original import error.
		}

		throw error;
	}

	return importRows.project;
}

function getTableForImportStep(stepKey) {
	if (stepKey === 'project') {
		return projects;
	}

	if (stepKey === 'actors') {
		return actors;
	}

	if (stepKey === 'events') {
		return events;
	}

	if (stepKey === 'references') {
		return references;
	}

	if (stepKey === 'objects') {
		return objects;
	}

	if (stepKey === 'objectEvents') {
		return objectEvents;
	}

	throw new Error(`Unsupported import step: ${stepKey}`);
}

async function insertRowsInChunks(db, step, options = {}) {
	if (!Array.isArray(step.rows) || step.rows.length === 0) {
		return 0;
	}

	const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
	const table = getTableForImportStep(step.key);
	let completedRows = 0;

	for (let index = 0; index < step.rows.length; index += PROJECT_IMPORT_CHUNK_SIZE) {
		const chunk = step.rows.slice(index, index + PROJECT_IMPORT_CHUNK_SIZE);
		await db.insert(table).values(chunk);
		completedRows += chunk.length;
		onProgress?.({
			completedRows,
			chunkIndex: Math.floor(index / PROJECT_IMPORT_CHUNK_SIZE) + 1,
			totalStepChunks: step.chunkCount
		});
	}

	return step.chunkCount;
}

export async function buildProjectBackup(projectId) {
	const backupRows = await getProjectBackupRows(projectId);

	return buildExportPayload(backupRows.project, backupRows);
}

export async function downloadProjectBackup(projectId) {
	const backup = await buildProjectBackup(projectId);
	const fileName = buildBackupFileName(backup.project.title);
	const blob = new Blob([JSON.stringify(backup, null, 2)], {
		type: 'application/json'
	});
	const objectUrl = URL.createObjectURL(blob);
	const link = document.createElement('a');

	link.href = objectUrl;
	link.download = fileName;
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(objectUrl), 0);

	return {
		fileName,
		project: backup.project
	};
}

export async function importProjectBackupFile(file, options = {}) {
	const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;

	if (!(file instanceof File)) {
		throw new Error('Choose a project backup file first.');
	}

	emitImportProgress(onProgress, {
		phase: 'reading-file',
		label: 'Reading backup file',
		detail: file.name,
		percent: 5
	});

	const source = await file.text();
	let parsedBackup;

	emitImportProgress(onProgress, {
		phase: 'parsing-file',
		label: 'Parsing backup file',
		detail: file.name,
		percent: 15
	});

	try {
		parsedBackup = JSON.parse(source);
	} catch {
		throw new Error('Project backup file is not valid JSON.');
	}

	emitImportProgress(onProgress, {
		phase: 'validating-file',
		label: 'Validating backup data',
		detail: file.name,
		percent: 25
	});

	const backup = assertBackupShape(parsedBackup);

	emitImportProgress(onProgress, {
		phase: 'preparing-import',
		label: 'Preparing import records',
		detail: backup.project.title,
		percent: PROJECT_IMPORT_PREPARATION_PERCENT
	});

	const importRows = buildImportedRows(backup);

	return insertImportedRows(importRows, { onProgress });
}
