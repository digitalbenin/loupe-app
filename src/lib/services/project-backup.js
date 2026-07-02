// Project backup: file I/O orchestration on top of the API layer in
// `$lib/api/backup.js`. This file only handles:
//   - file name generation
//   - JSON parsing and shape validation
//   - DOM-side download/upload triggers
//
// All database operations (the transactional, chunked, multi-table insert) live
// in `api/backup.js`.

import {
	buildProjectBackup as apiBuildProjectBackup,
	importProjectBackup as apiImportProjectBackup
} from '$lib/api/backup.js';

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

function assertBackupShape(backup) {
	if (!isRecord(backup)) {
		throw new Error('Backup file must contain a JSON object.');
	}

	if (backup.format !== 'db-provenance-tool/project-backup') {
		throw new Error('This file is not a supported project backup.');
	}

	if (backup.version !== 1) {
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

function emitImportProgress(onProgress, payload) {
	onProgress?.(payload);
}

export async function buildProjectBackup(projectId) {
	return apiBuildProjectBackup(projectId);
}

export async function downloadProjectBackup(projectId) {
	const result = await apiBuildProjectBackup(projectId);

	if (result.error) {
		throw new Error(result.error);
	}

	const backup = result.data;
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
		percent: 35
	});

	return apiImportProjectBackup(backup, { onProgress });
}
