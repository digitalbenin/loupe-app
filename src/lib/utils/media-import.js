const SUPPORTED_EXTENSIONS = new Set([
	'png',
	'jpg',
	'jpeg',
	'avif',
	'gif',
	'webp',
	'pdf',
	'mp4',
	'webm',
	'ogg',
	'mov',
	'm4v',
	'avi',
	'mp3',
	'wav',
	'aac',
	'flac'
]);

export const MEDIA_IMPORT_ENTITIES = ['objects', 'references'];

const MEDIA_IMPORT_ENTITY_CONFIG = {
	objects: {
		recordLabel: 'object',
		getPrimaryCandidates(record) {
			return record.inventoryNumber
				? [
					{
						value: record.inventoryNumber,
						type: 'inventoryNumber'
					}
				]
				: [];
		}
	},
	references: {
		recordLabel: 'reference',
		getPrimaryCandidates(record) {
			return record.title
				? [
					{
						value: record.title,
						type: 'title'
					}
				]
				: [];
		}
	}
};

function normalizeValue(value) {
	return String(value ?? '')
		.trim()
		.toLowerCase();
}

function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getFileExtension(name) {
	return String(name ?? '').split('.').pop()?.toLowerCase() ?? '';
}

function getBaseName(path) {
	return String(path ?? '').split(/[\\/]/).pop() ?? '';
}

function stripExtension(name) {
	return String(name ?? '').replace(/\.[^.]+$/, '');
}

export function isSupportedAssetFile(file) {
	if (!file) {
		return false;
	}

	if (file.type?.startsWith('image/') || file.type?.startsWith('video/') || file.type?.startsWith('audio/')) {
		return true;
	}

	return SUPPORTED_EXTENSIONS.has(getFileExtension(file.name));
}

function matchesCandidate(fileName, candidate) {
	const normalizedFileName = normalizeValue(fileName);
	const normalizedCandidate = normalizeValue(candidate);

	if (!normalizedCandidate) {
		return false;
	}

	if (normalizedFileName === normalizedCandidate) {
		return true;
	}

	if (normalizedCandidate.includes('.')) {
		return normalizedFileName.includes(normalizedCandidate);
	}

	const pattern = new RegExp(
		`(^|[^\\p{L}\\p{N}])${escapeRegExp(normalizedCandidate)}([^\\p{L}\\p{N}]|$)`,
		'u'
	);

	return pattern.test(normalizedFileName);
}

function fileMatchesCandidate(file, candidate) {
	const matchableNames = [file?.name, file?.webkitRelativePath].filter(Boolean);

	return matchableNames.some((fileName) => matchesCandidate(fileName, candidate));
}

function buildImportMediaCandidates(record) {
	const candidates = [];

	for (const entry of record.importMedia ?? []) {
		const baseName = getBaseName(entry);
		const stem = stripExtension(baseName);

		candidates.push({ value: entry, type: 'importMedia' });
		if (baseName && baseName !== entry) {
			candidates.push({ value: baseName, type: 'importMedia' });
		}
		if (stem && stem !== baseName) {
			candidates.push({ value: stem, type: 'importMedia' });
		}
	}

	const deduped = [];
	const seen = new Set();

	for (const candidate of candidates) {
		const key = `${candidate.type}:${normalizeValue(candidate.value)}`;
		if (!normalizeValue(candidate.value) || seen.has(key)) {
			continue;
		}
		seen.add(key);
		deduped.push(candidate);
	}

	return deduped;
}

function buildRecordCandidates(entity, record) {
	const config = MEDIA_IMPORT_ENTITY_CONFIG[entity];

	if (!config) {
		throw new Error(`Unsupported media import entity: ${entity}`);
	}

	return [...config.getPrimaryCandidates(record), ...buildImportMediaCandidates(record)];
}

function buildRecordIndex(entity, records) {
	return records.map((record) => ({
		record,
		candidates: buildRecordCandidates(entity, record)
	}));
}

function getNoMatchReason(entityKeys) {
	const labels = entityKeys
		.map((entity) => MEDIA_IMPORT_ENTITY_CONFIG[entity]?.recordLabel)
		.filter(Boolean);

	if (!labels.length) {
		return 'No exact match in import identifiers';
	}

	if (labels.length === 1) {
		return `No exact match in ${labels[0]} import identifiers`;
	}

	return `No exact match in ${labels.join(' or ')} import identifiers`;
}

function addReadyMatch(readyByEntity, entity, match, file) {
	const existing = readyByEntity[entity].get(match.record.id) ?? {
		record: match.record,
		files: []
	};

	existing.files.push({
		file,
		matchedBy: match.matchedCandidates
	});

	readyByEntity[entity].set(match.record.id, existing);
}

function finalizeEntityAnalysis(entity, readyMap) {
	const readyRecords = Array.from(readyMap.values()).sort((left, right) =>
		(left.record.title || left.record.name || left.record.id).localeCompare(
			right.record.title || right.record.name || right.record.id
		)
	);

	return {
		entity,
		readyRecords,
		readyFileCount: readyRecords.reduce((sum, entry) => sum + entry.files.length, 0)
	};
}

function analyzeFilesAgainstEntities(files, recordIndexByEntity, entityKeys) {
	const readyByEntity = Object.fromEntries(entityKeys.map((entity) => [entity, new Map()]));
	const droppedFiles = [];

	for (const file of files) {
		if (!isSupportedAssetFile(file)) {
			droppedFiles.push({
				file,
				reason: 'Unsupported file type'
			});
			continue;
		}

		let matchedEntityCount = 0;

		for (const entity of entityKeys) {
			const matches = [];

			for (const entry of recordIndexByEntity[entity] ?? []) {
				const matchedCandidates = entry.candidates.filter((candidate) =>
					fileMatchesCandidate(file, candidate.value)
				);

				if (matchedCandidates.length) {
					matches.push({
						record: entry.record,
						matchedCandidates
					});
				}
			}

			if (!matches.length) {
				continue;
			}

			matchedEntityCount += 1;
			addReadyMatch(readyByEntity, entity, matches[0], file);
		}

		if (!matchedEntityCount) {
			droppedFiles.push({
				file,
				reason: getNoMatchReason(entityKeys)
			});
		}
	}

	return {
		readyByEntity,
		droppedFiles
	};
}

export function analyzeEntityMediaImport(entity, files, records) {
	const config = MEDIA_IMPORT_ENTITY_CONFIG[entity];

	if (!config) {
		throw new Error(`Unsupported media import entity: ${entity}`);
	}

	const { readyByEntity, droppedFiles } = analyzeFilesAgainstEntities(
		files,
		{ [entity]: buildRecordIndex(entity, records) },
		[entity]
	);
	const result = finalizeEntityAnalysis(entity, readyByEntity[entity]);

	return {
		...result,
		droppedFiles,
		droppedFileCount: droppedFiles.length
	};
}

export function analyzeProjectMediaImport(files, recordsByEntity = {}) {
	const recordIndexByEntity = Object.fromEntries(
		MEDIA_IMPORT_ENTITIES.map((entity) => [entity, buildRecordIndex(entity, recordsByEntity[entity] ?? [])])
	);
	const { readyByEntity, droppedFiles } = analyzeFilesAgainstEntities(
		files,
		recordIndexByEntity,
		MEDIA_IMPORT_ENTITIES
	);
	const entities = Object.fromEntries(
		MEDIA_IMPORT_ENTITIES.map((entity) => [entity, finalizeEntityAnalysis(entity, readyByEntity[entity])])
	);

	return {
		entities,
		droppedFiles,
		droppedFileCount: droppedFiles.length,
		readyFileCount: MEDIA_IMPORT_ENTITIES.reduce(
			(sum, entity) => sum + (entities[entity]?.readyFileCount ?? 0),
			0
		)
	};
}

export function analyzeObjectMediaImport(files, objects) {
	return analyzeEntityMediaImport('objects', files, objects);
}