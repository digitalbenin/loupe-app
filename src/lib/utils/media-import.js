const SUPPORTED_EXTENSIONS = new Set([
	'png',
	'jpg',
	'jpeg',
	'avif',
	'gif',
	'webp',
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

function buildObjectCandidates(object) {
	const candidates = [];

	if (object.inventoryNumber) {
		candidates.push({
			value: object.inventoryNumber,
			type: 'inventoryNumber'
		});
	}

	for (const entry of object.importMedia ?? []) {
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

export function analyzeObjectMediaImport(files, objects) {
	const objectIndex = objects.map((object) => ({
		object,
		candidates: buildObjectCandidates(object)
	}));

	const readyByObject = new Map();
	const droppedFiles = [];

	for (const file of files) {
		if (!isSupportedAssetFile(file)) {
			droppedFiles.push({
				file,
				reason: 'Unsupported file type'
			});
			continue;
		}

		const matches = [];

		for (const entry of objectIndex) {
			const matchedCandidates = entry.candidates.filter((candidate) =>
				matchesCandidate(file.name, candidate.value)
			);

			if (matchedCandidates.length) {
				matches.push({
					object: entry.object,
					matchedCandidates
				});
			}
		}

		if (matches.length === 0) {
			droppedFiles.push({
				file,
				reason: 'No exact match in inventory number or importMedia'
			});
			continue;
		}

		if (matches.length > 1) {
			droppedFiles.push({
				file,
				reason: `Ambiguous match: ${matches.map((entry) => entry.object.title).join(', ')}`
			});
			continue;
		}

		const match = matches[0];
		const existing = readyByObject.get(match.object.id) ?? {
			object: match.object,
			files: []
		};

		existing.files.push({
			file,
			matchedBy: match.matchedCandidates
		});

		readyByObject.set(match.object.id, existing);
	}

	const readyObjects = Array.from(readyByObject.values()).sort((left, right) =>
		left.object.title.localeCompare(right.object.title)
	);

	return {
		readyObjects,
		droppedFiles,
		readyFileCount: readyObjects.reduce((sum, entry) => sum + entry.files.length, 0),
		droppedFileCount: droppedFiles.length
	};
}

export function getFileLabel(file) {
	return file.webkitRelativePath || file.name;
}