import { dev } from '$app/environment';
import { resolve } from '$app/paths';

import { EVENT_TYPE_VALUES } from '$lib/config/event-types.js';
import { getProjectSummary } from '$lib/api/projects.js';
import { createRecords } from '$lib/db/queries.js';
import { buildMediaAssetPath, writeAssetBytes } from '$lib/services/assets.js';
import { normalizeEdtfValue } from '$lib/utils/edtf.js';
import { now } from '$lib/utils/payload.js';

const VALID_EVENT_TYPES = new Set(EVENT_TYPE_VALUES);
const DEFAULT_EVENT_TITLE = 'unkown';
const SEED_SOURCE_PATH = 'static/import-samples/provenance_research_update.json';
const SEED_FETCH_PATH = '/import-samples/provenance_research_update.json';
const SEED_BUNDLE_PATH = 'static/import-samples/provenance-research-seed.zip';
const SEED_BUNDLE_FETCH_PATH = '/import-samples/provenance-research-seed.zip';
const SEED_BUNDLE_MANIFEST_PATH = 'static/import-samples/provenance-research-seed.manifest.json';
const SEED_BUNDLE_MANIFEST_FETCH_PATH = '/import-samples/provenance-research-seed.manifest.json';
const SEED_BUNDLE_MANIFEST_ENTRY = 'images.json';
const BUNDLED_IMAGE_ENTITY = 'objects';
const BUNDLED_IMAGE_EXTENSION = 'avif';
const IMPORT_CHUNK_SIZE = 200;
const PROGRESS_INTERVAL_MS = 1000;
// Writing records is a small share of the wall clock but thousands of inserts,
// so it gets a fixed slice at the end of the single progress bar rather than a
// bar of its own.
const IMAGE_PHASE_PERCENT = 95;

const EVENT_ENTITIES = ['objects', 'actors', 'events', 'references'];

function normalizeText(value) {
	if (typeof value !== 'string') {
		return '';
	}

	return value.trim();
}

function normalizeName(value, fallback) {
	const normalized = normalizeText(value);
	return normalized || fallback;
}

function normalizeArray(value) {
	return Array.isArray(value) ? value : [];
}

function uniqueStrings(values) {
	const result = [];
	const seen = new Set();

	for (const value of values) {
		const normalized = normalizeText(value);
		if (!normalized) {
			continue;
		}

		const key = normalized.toLocaleLowerCase();
		if (seen.has(key)) {
			continue;
		}

		seen.add(key);
		result.push(normalized);
	}

	return result;
}

function normalizeIdentifier(value) {
	const normalized = normalizeText(value);
	return normalized || null;
}

function buildSeedImageUrl(value) {
	const normalized = normalizeText(value);
	if (!normalized) {
		return '';
	}

	try {
		const url = new URL(normalized);
		url.searchParams.set('auto', 'format');
		url.searchParams.set('fit', 'max');
		url.searchParams.set('q', '75');
		url.searchParams.set('w', '500');
		return url.toString();
	} catch {
		return normalized;
	}
}

// Must stay in sync with scripts/build-seed-bundle.mjs — the bundle is keyed by
// this value, so a mismatch means the image is simply never matched.
function buildSourceImageKey(sourceObject) {
	return (
		normalizeIdentifier(sourceObject?.db_id) ??
		normalizeIdentifier(sourceObject?.object_id) ??
		normalizeIdentifier(sourceObject?._id)
	);
}

function normalizeImageExtension(value) {
	const extension = normalizeText(value).replace(/^\./, '').toLowerCase();
	return /^[a-z0-9]+$/.test(extension) ? extension : '';
}

function deriveImageExtension(fileName) {
	const baseName = normalizeText(fileName).split('/').pop() ?? '';
	return normalizeImageExtension(baseName.split('.').pop());
}

// Returns a Map of image key -> { extension, entry } where `entry` is the JSZip
// entry holding the image bytes. Returns null when the bundle is absent, which
// keeps the seed working (remote URLs only) on a fresh checkout.
async function loadSeedBundle() {
	let archive;

	try {
		const response = await fetch(resolve(SEED_BUNDLE_FETCH_PATH));

		if (!response.ok) {
			return null;
		}

		const { default: JSZip } = await import('jszip');
		archive = await JSZip.loadAsync(await response.arrayBuffer());
	} catch {
		return null;
	}

	const manifestEntry = archive.file(SEED_BUNDLE_MANIFEST_ENTRY);

	if (!manifestEntry) {
		return null;
	}

	let payload;

	try {
		payload = JSON.parse(await manifestEntry.async('string'));
	} catch {
		return null;
	}

	const bundledImages = new Map();

	for (const [key, value] of Object.entries(payload?.images ?? {})) {
		const fileName = normalizeText(value?.file);
		const entry = fileName ? archive.file(fileName) : null;

		// Skip manifest entries whose bytes are missing so the payload builder
		// never records a media path that cannot be read back.
		if (!key || !entry) {
			continue;
		}

		bundledImages.set(key, {
			extension:
				normalizeImageExtension(value?.extension) ||
				deriveImageExtension(fileName) ||
				BUNDLED_IMAGE_EXTENSION,
			entry
		});
	}

	return bundledImages.size ? bundledImages : null;
}

// Writes the bundled bytes verbatim. The bundle ships images already resized and
// AVIF-encoded by scripts/build-seed-bundle.mjs, so there is nothing to process
// here — previews read them through getThumbnailAssetPath's fallback and the PDF
// report re-encodes AVIF to JPEG through normalizeImageBlobForPdf.
async function storeBundledObjectImage({ projectId, recordId, imageKey, bundled }) {
	const assetPath = buildMediaAssetPath({
		projectId,
		entity: BUNDLED_IMAGE_ENTITY,
		recordId,
		index: 0,
		extension: bundled.extension,
		originalName: imageKey
	});

	await writeAssetBytes(assetPath, await bundled.entry.async('uint8array'));

	return assetPath;
}

function normalizeActorNameKey(value) {
	return normalizeText(value).replace(/\s+/g, ' ').toLocaleLowerCase();
}

function buildTitle(sourceObject) {
	return normalizeText(sourceObject?.object_id) || 'Unknown object';
}

function buildObjectMetadata(sourceObject) {
	const metadata = {};
	const categoryNames = uniqueStrings(
		normalizeArray(sourceObject?.categories).map((entry) => entry?.name)
	);
	const englishDesignations = uniqueStrings(
		normalizeArray(sourceObject?.english_designations).map((entry) => entry?.name)
	);
	const edoDesignations = uniqueStrings(
		normalizeArray(sourceObject?.edo_designations).map((entry) => entry?.name)
	);

	if (categoryNames.length) {
		metadata.categories = categoryNames;
	}

	if (englishDesignations.length) {
		metadata.englishDesignations = englishDesignations;
	}

	if (edoDesignations.length) {
		metadata.edoDesignations = edoDesignations;
	}

	return metadata;
}

function formatLocation(location) {
	if (!location || typeof location !== 'object') {
		return null;
	}

	const parts = uniqueStrings([location.place, location.city, location.country?.name]);
	return parts.length ? parts.join(', ') : null;
}

function parseIsoDate(value) {
	const normalized = normalizeText(value);
	if (!normalized) {
		return null;
	}

	const date = new Date(normalized);
	if (!Number.isFinite(date.getTime())) {
		return null;
	}

	return date;
}

function formatDateParts(date) {
	return {
		year: String(date.getUTCFullYear()).padStart(4, '0'),
		month: String(date.getUTCMonth() + 1).padStart(2, '0'),
		day: String(date.getUTCDate()).padStart(2, '0')
	};
}

function deriveApproximateDateFromIso(dateStart, dateEnd) {
	const start = parseIsoDate(dateStart);
	const end = parseIsoDate(dateEnd);

	if (!start && !end) {
		return null;
	}

	if (start && !end) {
		const parts = formatDateParts(start);
		return `${parts.year}-${parts.month}-${parts.day}`;
	}

	if (!start && end) {
		const parts = formatDateParts(end);
		return `${parts.year}-${parts.month}-${parts.day}`;
	}

	const startParts = formatDateParts(start);
	const endParts = formatDateParts(end);

	if (
		startParts.year === endParts.year &&
		startParts.month === endParts.month &&
		startParts.day === endParts.day
	) {
		return `${startParts.year}-${startParts.month}-${startParts.day}`;
	}

	if (startParts.year === endParts.year && startParts.month === endParts.month) {
		return `${startParts.year}-${startParts.month}`;
	}

	if (startParts.year === endParts.year) {
		return startParts.year;
	}

	return `${startParts.year}/${endParts.year}`;
}

function normalizeApproximationQualifier(endpoint) {
	const markers = endpoint.match(/[?~%]/g) ?? [];
	if (!markers.length) {
		return '';
	}

	if (markers.includes('%') || (markers.includes('?') && markers.includes('~'))) {
		return '%';
	}

	return markers.includes('~') ? '~' : '?';
}

function sanitizeDateBase(base) {
	const normalized = normalizeText(base).replace(/\s+/g, '').toUpperCase();
	if (!normalized) {
		return null;
	}

	if (
		/^-?\d{4}$/.test(normalized) ||
		/^-?\d{3}X$/.test(normalized) ||
		/^-?\d{2}XX$/.test(normalized)
	) {
		return normalized;
	}

	const match = normalized.match(
		/^(?<year>-?\d{4})(?:-(?<month>\d{2}|XX|00)(?:-(?<day>\d{2}|XX|00))?)?$/
	);
	if (!match?.groups) {
		return null;
	}

	const { year, month = '', day = '' } = match.groups;
	if (!month) {
		return year;
	}

	const normalizedMonth = month === '00' ? 'XX' : month;
	if (normalizedMonth !== 'XX') {
		const monthNumber = Number.parseInt(normalizedMonth, 10);
		if (!Number.isFinite(monthNumber) || monthNumber < 1 || monthNumber > 12) {
			return year;
		}
	}

	if (!day) {
		return `${year}-${normalizedMonth}`;
	}

	const normalizedDay = day === '00' ? 'XX' : day;
	if (normalizedMonth === 'XX' && normalizedDay !== 'XX') {
		return `${year}-XX-XX`;
	}

	if (normalizedDay !== 'XX') {
		const dayNumber = Number.parseInt(normalizedDay, 10);
		if (!Number.isFinite(dayNumber) || dayNumber < 1 || dayNumber > 31) {
			return `${year}-${normalizedMonth}`;
		}
	}

	return `${year}-${normalizedMonth}-${normalizedDay}`;
}

function approximateEdtfEndpoint(endpoint) {
	const trimmed = normalizeText(endpoint);
	if (!trimmed || trimmed === '..') {
		return trimmed;
	}

	const qualifier = normalizeApproximationQualifier(trimmed);
	const base = sanitizeDateBase(trimmed.replace(/[?~%]/g, ''));
	if (!base) {
		return null;
	}

	return `${base}${qualifier}`;
}

function approximateLevel1Edtf(rawValue, dateStart, dateEnd) {
	const raw = normalizeText(rawValue);

	if (raw) {
		try {
			return normalizeEdtfValue(raw);
		} catch {
			// Fall through to approximation.
		}

		const slashIndex = raw.indexOf('/');
		if (slashIndex !== -1 && slashIndex === raw.lastIndexOf('/')) {
			const start = approximateEdtfEndpoint(raw.slice(0, slashIndex));
			const end = approximateEdtfEndpoint(raw.slice(slashIndex + 1));
			if (start !== null && end !== null) {
				try {
					return normalizeEdtfValue(`${start}/${end}`);
				} catch {
					// Fall through to ISO fallback.
				}
			}
		} else {
			const single = approximateEdtfEndpoint(raw);
			if (single !== null) {
				try {
					return normalizeEdtfValue(single);
				} catch {
					// Fall through to ISO fallback.
				}
			}
		}
	}

	const fallback = deriveApproximateDateFromIso(dateStart, dateEnd);
	if (!fallback) {
		return null;
	}

	try {
		return normalizeEdtfValue(fallback);
	} catch {
		return null;
	}
}

function buildEventTitle(eventSource) {
	return normalizeText(eventSource?.title) || DEFAULT_EVENT_TITLE;
}

function buildEventType(eventSource) {
	const normalized = normalizeText(eventSource?.category);
	return VALID_EVENT_TYPES.has(normalized) ? normalized : 'unknown';
}

function buildActorRoleLines(actorEntries) {
	const lines = [];

	for (const entry of normalizeArray(actorEntries)) {
		const actorName = normalizeText(entry?.actor?.name);
		const roleNames = uniqueStrings(normalizeArray(entry?.actor?.roles).map((role) => role?.name));
		if (!actorName || !roleNames.length) {
			continue;
		}

		lines.push(`- ${actorName}: ${roleNames.join('; ')}`);
	}

	return lines;
}

function buildContextLines(contexts) {
	const lines = [];

	for (const context of normalizeArray(contexts)) {
		const category = normalizeText(context?.category);
		const title = normalizeText(context?.title);
		if (!category && !title) {
			continue;
		}

		lines.push(`- ${category ? `[${category}] ` : ''}${title}`.trim());
	}

	return lines;
}

function buildObjectEventNotes(sourceEvent, normalizedDateEdtf) {
	const lines = [];
	const connectionType = normalizeText(sourceEvent?.connection_type);
	const connectionCriteria = uniqueStrings(sourceEvent?.connection_criteria ?? []);
	const contextLines = buildContextLines(sourceEvent?.contexts);
	const actorRoleLines = buildActorRoleLines(sourceEvent?.actors);
	const rawEdtf = normalizeText(sourceEvent?.event?.date_EDTF?.edtf);

	if (connectionType) {
		lines.push(`Connection type: ${connectionType}`);
	}

	if (connectionCriteria.length) {
		lines.push(`Connection criteria: ${connectionCriteria.join('; ')}`);
	}

	if (rawEdtf && normalizedDateEdtf && rawEdtf !== normalizedDateEdtf) {
		lines.push(`Imported EDTF source: ${rawEdtf}`);
	}

	if (contextLines.length) {
		lines.push('Contexts:');
		lines.push(...contextLines);
	}

	if (actorRoleLines.length) {
		lines.push('Actor roles:');
		lines.push(...actorRoleLines);
	}

	return lines.length ? lines.join('\n') : null;
}

function createActorRegistry(projectId, timestamp) {
	const actorsById = new Map();
	const lookup = new Map();

	function registerSourceActor(sourceActor) {
		if (!sourceActor) {
			return null;
		}

		const keys = [
			normalizeIdentifier(sourceActor.db_id)
				? `db:${normalizeIdentifier(sourceActor.db_id)}`
				: null,
			normalizeIdentifier(sourceActor._id) ? `id:${normalizeIdentifier(sourceActor._id)}` : null,
			normalizeActorNameKey(sourceActor.name)
				? `name:${normalizeActorNameKey(sourceActor.name)}`
				: null
		].filter(Boolean);

		for (const key of keys) {
			const existingId = lookup.get(key);
			if (existingId && actorsById.has(existingId)) {
				return actorsById.get(existingId);
			}
		}

		const actor = {
			id: crypto.randomUUID(),
			projectId,
			name: normalizeName(sourceActor.name, 'Unknown actor'),
			description: null,
			viafId: null,
			wikidataId: null,
			links: [],
			createdAt: timestamp,
			updatedAt: timestamp
		};

		actorsById.set(actor.id, actor);
		for (const key of keys) {
			lookup.set(key, actor.id);
		}

		return actor;
	}

	return {
		registerSourceActor,
		getAllActors: () => Array.from(actorsById.values())
	};
}

function createEventRegistry(projectId, timestamp) {
	const eventsById = new Map();
	const lookup = new Map();

	function registerSourceEvent(sourceEvent, dateStart, dateEnd) {
		const normalizedDateEdtf = approximateLevel1Edtf(
			sourceEvent?.date_EDTF?.edtf,
			dateStart,
			dateEnd
		);
		const eventRecord = {
			title: buildEventTitle(sourceEvent),
			type: buildEventType(sourceEvent),
			dateEdtf: normalizedDateEdtf,
			locationStart: formatLocation(sourceEvent?.location_start),
			locationEnd: formatLocation(sourceEvent?.location_end)
		};

		const keyParts = [
			normalizeIdentifier(sourceEvent?._id) ? `id:${normalizeIdentifier(sourceEvent._id)}` : null,
			`fallback:${eventRecord.type}|${eventRecord.title}|${eventRecord.dateEdtf ?? ''}|${eventRecord.locationStart ?? ''}|${eventRecord.locationEnd ?? ''}`
		].filter(Boolean);

		for (const key of keyParts) {
			const existingId = lookup.get(key);
			if (existingId && eventsById.has(existingId)) {
				return {
					event: eventsById.get(existingId),
					normalizedDateEdtf
				};
			}
		}

		const event = {
			id: crypto.randomUUID(),
			projectId,
			title: eventRecord.title,
			type: eventRecord.type,
			dateEdtf: eventRecord.dateEdtf,
			locationStart: eventRecord.locationStart,
			locationEnd: eventRecord.locationEnd,
			description: null,
			notes: null,
			price: null,
			currency: null,
			createdAt: timestamp,
			updatedAt: timestamp
		};

		eventsById.set(event.id, event);
		for (const key of keyParts) {
			lookup.set(key, event.id);
		}

		return { event, normalizedDateEdtf };
	}

	return {
		registerSourceEvent,
		getAllEvents: () => Array.from(eventsById.values())
	};
}

// Reports progress at most once per interval — a run over thousands of objects
// would otherwise push thousands of updates into Svelte reactivity. Returns true
// when the payload was actually delivered, which lets callers yield a frame only
// when there is something new on screen to paint.
function createProgressReporter(onProgress) {
	if (typeof onProgress !== 'function') {
		return () => false;
	}

	let lastReportedAt = 0;

	return (payload, { force = false } = {}) => {
		const timestamp = Date.now();

		if (!force && timestamp - lastReportedAt < PROGRESS_INTERVAL_MS) {
			return false;
		}

		lastReportedAt = timestamp;
		onProgress(payload);

		return true;
	};
}

function yieldToBrowser() {
	return new Promise((done) => requestAnimationFrame(done));
}

async function buildSeedPayloads(
	projectId,
	sourceRecords,
	{ bundledImages = null, report = () => false } = {}
) {
	const timestamp = now();
	const actorRegistry = createActorRegistry(projectId, timestamp);
	const eventRegistry = createEventRegistry(projectId, timestamp);
	const objectsPayload = [];
	const objectEventsPayload = [];
	let rawProvenanceEventCount = 0;
	let bundledImageCount = 0;
	let failedImageCount = 0;
	let attemptedImageCount = 0;

	// Counted up front so the reported number and its total are always the same
	// unit (images), instead of mixing an object index with an image count.
	const plannedImageCount = sourceRecords.reduce((total, sourceObject) => {
		const key = buildSourceImageKey(sourceObject);
		return total + (key && bundledImages?.has(key) ? 1 : 0);
	}, 0);

	for (const [objectIndex, sourceObject] of sourceRecords.entries()) {
		const ownerActor = actorRegistry.registerSourceActor(sourceObject?.institution);
		const objectId = crypto.randomUUID();
		const imageUrl = buildSeedImageUrl(sourceObject?.image?.url);
		const metadata = buildObjectMetadata(sourceObject);
		const imageKey = buildSourceImageKey(sourceObject);
		const bundled = bundledImages && imageKey ? bundledImages.get(imageKey) : null;
		let localImagePath = null;

		if (bundled) {
			attemptedImageCount += 1;

			try {
				localImagePath = await storeBundledObjectImage({
					projectId,
					recordId: objectId,
					imageKey,
					bundled
				});
				bundledImageCount += 1;
			} catch {
				failedImageCount += 1;
			}
		}

		// Skipped entirely when there is nothing to copy, so a bundle-less run goes
		// straight to the save phase instead of sitting at 0 / 0 images.
		if (plannedImageCount > 0) {
			const failureNote = failedImageCount ? ` · ${failedImageCount.toLocaleString()} failed` : '';

			const reported = report(
				{
					label: 'Copying images',
					detail: `${attemptedImageCount.toLocaleString()} / ${plannedImageCount.toLocaleString()} images${failureNote}`,
					percent: (attemptedImageCount / plannedImageCount) * IMAGE_PHASE_PERCENT
				},
				{ force: objectIndex + 1 === sourceRecords.length }
			);

			if (reported) {
				await yieldToBrowser();
			}
		}

		// One entry per picture. Storing the remote URL as its own entry makes the
		// media field render the same image twice, so the origin travels as
		// `sourceUrl` metadata instead and getExportableMediaEntries turns it back
		// into a remote entry when the data is exported without assets.
		const media = [];

		if (localImagePath) {
			media.push({ url: localImagePath, remote: false, sourceUrl: imageUrl || null });
		} else if (imageUrl) {
			media.push({ url: imageUrl, remote: true });
		}

		objectsPayload.push({
			id: objectId,
			projectId,
			title: buildTitle(sourceObject),
			inventoryNumber: normalizeIdentifier(sourceObject?.object_id),
			ownerId: ownerActor?.id ?? null,
			link: null,
			metadata,
			media,
			importMedia: imageUrl ? [imageUrl] : [],
			createdAt: timestamp,
			updatedAt: timestamp
		});

		for (const [index, sourceLink] of normalizeArray(sourceObject?.provenance_events).entries()) {
			rawProvenanceEventCount += 1;
			const isProductionEvent = buildEventType(sourceLink?.event) === 'production';
			const { event, normalizedDateEdtf } = eventRegistry.registerSourceEvent(
				sourceLink?.event,
				sourceLink?.date_start,
				sourceLink?.date_end
			);

			const sourceActorIds = [];
			const targetActorIds = [];
			const intermediateActorIds = [];

			for (const actorEntry of normalizeArray(sourceLink?.actors)) {
				const actor = actorRegistry.registerSourceActor(actorEntry?.actor);
				if (!actor) {
					continue;
				}

				if (actorEntry?.type === 'source') {
					(isProductionEvent ? targetActorIds : sourceActorIds).push(actor.id);
				} else if (actorEntry?.type === 'target') {
					(isProductionEvent ? sourceActorIds : targetActorIds).push(actor.id);
				} else if (actorEntry?.type === 'intermediary') {
					intermediateActorIds.push(actor.id);
				}
			}

			objectEventsPayload.push({
				id: crypto.randomUUID(),
				projectId,
				objectId,
				eventId: event.id,
				sourceActorIds: Array.from(new Set(sourceActorIds)),
				targetActorIds: Array.from(new Set(targetActorIds)),
				intermediateActorIds: Array.from(new Set(intermediateActorIds)),
				referenceIds: [],
				sortOrder: index,
				notes: buildObjectEventNotes(sourceLink, normalizedDateEdtf),
				createdAt: timestamp,
				updatedAt: timestamp
			});
		}
	}

	return {
		objects: objectsPayload,
		actors: actorRegistry.getAllActors(),
		events: eventRegistry.getAllEvents(),
		objectEvents: objectEventsPayload,
		rawObjectCount: sourceRecords.length,
		rawProvenanceEventCount,
		bundledImageCount,
		failedImageCount
	};
}
async function loadSourceRecords() {
	const response = await fetch(resolve(SEED_FETCH_PATH));

	if (!response.ok) {
		throw new Error(`Unable to load seed data from ${SEED_SOURCE_PATH}.`);
	}

	const payload = await response.json();
	return Array.isArray(payload) ? payload : [];
}

async function createRecordsInChunks(entity, records, onChunkInserted = null) {
	let insertedCount = 0;

	for (let index = 0; index < records.length; index += IMPORT_CHUNK_SIZE) {
		const chunk = records.slice(index, index + IMPORT_CHUNK_SIZE);
		if (!chunk.length) {
			continue;
		}

		const inserted = await createRecords(entity, chunk);
		const insertedInChunk = Array.isArray(inserted) ? inserted.length : 0;
		insertedCount += insertedInChunk;

		await onChunkInserted?.(insertedInChunk);
	}

	return insertedCount;
}

// Small sidecar written next to the archive by scripts/build-seed-bundle.mjs, so
// the summary page can report bundle status without downloading the whole zip.
async function loadSeedBundleManifest() {
	try {
		const response = await fetch(resolve(SEED_BUNDLE_MANIFEST_FETCH_PATH));

		if (!response.ok) {
			return null;
		}

		const payload = await response.json();
		const images = payload?.images;

		if (!images || typeof images !== 'object') {
			return null;
		}

		return {
			imageCount: Object.keys(images).length,
			generatedAt: normalizeText(payload?.generatedAt) || null
		};
	} catch {
		return null;
	}
}

export async function getProvenanceResearchSeedSummary() {
	const sourceRecords = await loadSourceRecords();
	const institutionCount = uniqueStrings(
		sourceRecords.map((entry) => entry?.institution?.name)
	).length;
	const rawProvenanceEventCount = sourceRecords.reduce(
		(total, entry) => total + normalizeArray(entry?.provenance_events).length,
		0
	);

	const actorKeys = new Set();
	const eventKeys = new Set();

	for (const sourceObject of sourceRecords) {
		if (sourceObject?.institution?.name) {
			actorKeys.add(normalizeText(sourceObject.institution.name).toLocaleLowerCase());
		}

		for (const sourceLink of normalizeArray(sourceObject?.provenance_events)) {
			for (const actorEntry of normalizeArray(sourceLink?.actors)) {
				const dbId = normalizeIdentifier(actorEntry?.actor?.db_id);
				const actorName = normalizeText(actorEntry?.actor?.name);
				actorKeys.add(dbId ? `db:${dbId}` : actorName.toLocaleLowerCase());
			}

			const sourceEvent = sourceLink?.event;
			const eventId = normalizeIdentifier(sourceEvent?._id);
			const fallback = `${buildEventType(sourceEvent)}|${buildEventTitle(sourceEvent)}|${approximateLevel1Edtf(sourceEvent?.date_EDTF?.edtf, sourceLink?.date_start, sourceLink?.date_end) ?? ''}|${formatLocation(sourceEvent?.location_start) ?? ''}|${formatLocation(sourceEvent?.location_end) ?? ''}`;
			eventKeys.add(eventId ? `id:${eventId}` : fallback);
		}
	}

	const bundle = await loadSeedBundleManifest();

	return {
		sourcePath: SEED_SOURCE_PATH,
		objects: sourceRecords.length,
		rawProvenanceEvents: rawProvenanceEventCount,
		institutions: institutionCount,
		actors: actorKeys.size,
		events: eventKeys.size,
		bundlePath: SEED_BUNDLE_PATH,
		bundleManifestPath: SEED_BUNDLE_MANIFEST_PATH,
		bundleImages: bundle?.imageCount ?? 0,
		bundleGeneratedAt: bundle?.generatedAt ?? null
	};
}

export async function seedProvenanceResearchProject(projectId, { onProgress = null } = {}) {
	if (!dev) {
		throw new Error('This seed is available only in development.');
	}

	const summaryResult = await getProjectSummary(projectId);
	const counts = summaryResult.data ?? {};
	const populatedEntities = EVENT_ENTITIES.filter((entity) => Number(counts?.[entity] ?? 0) > 0);

	if (populatedEntities.length) {
		throw new Error(
			`This seed requires an empty project. Existing data found in: ${populatedEntities.join(', ')}.`
		);
	}

	const sourceRecords = await loadSourceRecords();
	const bundledImages = await loadSeedBundle();
	const report = createProgressReporter(onProgress);
	const payloads = await buildSeedPayloads(projectId, sourceRecords, { bundledImages, report });

	const totalRecords =
		payloads.actors.length +
		payloads.events.length +
		payloads.objects.length +
		payloads.objectEvents.length;
	let savedRecords = 0;

	async function reportSavedRecords(insertedInChunk, { force = false } = {}) {
		savedRecords += insertedInChunk;

		const savedRatio = totalRecords > 0 ? savedRecords / totalRecords : 1;
		const reported = report(
			{
				label: 'Saving records',
				detail: `${savedRecords.toLocaleString()} / ${totalRecords.toLocaleString()} records`,
				percent: IMAGE_PHASE_PERCENT + savedRatio * (100 - IMAGE_PHASE_PERCENT)
			},
			{ force: force || savedRecords >= totalRecords }
		);

		if (reported) {
			await yieldToBrowser();
		}
	}

	// Announce the save phase straight away so the label switches the moment the
	// image pass ends instead of waiting out the throttle window.
	await reportSavedRecords(0, { force: true });

	await createRecordsInChunks('actors', payloads.actors, reportSavedRecords);
	await createRecordsInChunks('events', payloads.events, reportSavedRecords);
	await createRecordsInChunks('objects', payloads.objects, reportSavedRecords);
	await createRecordsInChunks('object-events', payloads.objectEvents, reportSavedRecords);

	return {
		objects: payloads.objects.length,
		actors: payloads.actors.length,
		events: payloads.events.length,
		objectEvents: payloads.objectEvents.length,
		rawProvenanceEvents: payloads.rawProvenanceEventCount,
		bundledImages: payloads.bundledImageCount,
		failedImages: payloads.failedImageCount
	};
}
