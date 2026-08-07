// Object-level exports (metadata CSV, provenance events CSV/JSON).
// Follows the same conventions as project-export.js: `|` multi-value
// separator, RFC-4180 CSV escaping, blob → anchor download, sanitized
// filenames. The PDF report lives in `object-report.js`.

import { sanitizeFileNameSegment } from '$lib/services/project-backup.js';
import { isRecord } from '$lib/services/assets.js';

const MULTI_VALUE_SEPARATOR = '|';

function nowDateStamp() {
	return new Date().toISOString().slice(0, 10);
}

function formatPlainValue(value) {
	if (value == null) {
		return '';
	}

	if (Array.isArray(value)) {
		return value
			.map((entry) => formatPlainValue(entry))
			.filter(Boolean)
			.join(MULTI_VALUE_SEPARATOR);
	}

	if (typeof value === 'object') {
		return Object.entries(value)
			.map(([key, entryValue]) => {
				const normalizedValue = formatPlainValue(entryValue);
				return normalizedValue ? `${key}:${normalizedValue}` : key;
			})
			.filter(Boolean)
			.join(MULTI_VALUE_SEPARATOR);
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

function buildCsv(headers, rows) {
	const headerLine = headers.map((header) => escapeCsvCell(header)).join(',');
	const bodyLines = rows.map((row) =>
		headers.map((header) => escapeCsvCell(row[header] ?? '')).join(',')
	);
	return [headerLine, ...bodyLines].join('\n');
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

function downloadText(content, fileName, mimeType = 'text/plain;charset=utf-8') {
	triggerDownload(new Blob([content], { type: mimeType }), fileName);
}

// ---------------------------------------------------------------------------
// Object metadata (CSV) — one row; each custom-data key becomes its own column.
// ---------------------------------------------------------------------------

export function buildObjectMetadataCsv(record, ownerName = '') {
	const metadata = isRecord(record?.metadata) ? record.metadata : {};

	const headers = [
		'Title',
		'Inventory number',
		'Current owner',
		'Link',
		...Object.keys(metadata)
	];

	const row = {
		Title: String(record?.title ?? '').trim(),
		'Inventory number': String(record?.inventoryNumber ?? '').trim(),
		'Current owner': ownerName,
		Link: String(record?.link ?? '').trim(),
		...Object.fromEntries(
			Object.entries(metadata).map(([key, value]) => [key, formatPlainValue(value)])
		)
	};

	return buildCsv(headers, [row]);
}

export function buildObjectMetadataFileName(record) {
	const base = sanitizeFileNameSegment(record?.inventoryNumber || record?.title || 'object');
	return `${base}-metadata-${nowDateStamp()}.csv`;
}

export function exportObjectMetadataCsv({ record, selectOptions }) {
	const owner = (selectOptions?.actors ?? []).find((option) => option?.value === record?.ownerId);
	const ownerName = owner?.label ?? '';
	const csv = buildObjectMetadataCsv(record, ownerName);
	downloadText(csv, buildObjectMetadataFileName(record), 'text/csv;charset=utf-8');
}

// ---------------------------------------------------------------------------
// Provenance events (CSV) — one row per linked event.
// ---------------------------------------------------------------------------

function actorsToText(actors) {
	return Array.isArray(actors)
		? actors.map((actor) => actor?.name ?? '').filter(Boolean).join(', ')
		: '';
}

// CSV is the tabular format: one column per actor role (Source/Target/
// Intermediary) and one column per reference field (title/link/description).
export function buildProvenanceEventsCsv(linkedEvents) {
	const headers = [
		'Event title',
		'Event type',
		'Date (EDTF)',
		'Location (start)',
		'Location (end)',
		'Description',
		'Notes',
		'Price',
		'Currency',
		'Actors (Source)',
		'Actors (Target)',
		'Actors (Intermediary)',
		'References (title)',
		'References (link)',
		'References (description)'
	];

	const rows = (Array.isArray(linkedEvents) ? linkedEvents : []).map((event) => {
		const refField = (field) =>
			Array.isArray(event?.references)
				? event.references
					.map((ref) => String(ref?.[field] ?? '').trim())
					.filter(Boolean)
					.join(' | ')
				: '';

		return {
			'Event title': String(event?.eventTitle ?? '').trim(),
			'Event type': String(event?.eventType ?? '').trim(),
			'Date (EDTF)': String(event?.eventDateEdtf ?? '').trim(),
			'Location (start)': String(event?.eventLocationStart ?? '').trim(),
			'Location (end)': String(event?.eventLocationEnd ?? '').trim(),
			Description: String(event?.eventDescription ?? '').trim(),
			Notes: String(event?.eventNotes ?? '').trim(),
			Price: event?.eventPrice ?? '',
			Currency: String(event?.eventCurrency ?? '').trim(),
			'Actors (Source)': actorsToText(event?.sourceActors),
			'Actors (Target)': actorsToText(event?.targetActors),
			'Actors (Intermediary)': actorsToText(event?.intermediateActors),
			'References (title)': refField('title'),
			'References (link)': refField('link'),
			'References (description)': refField('description')
		};
	});

	return buildCsv(headers, rows);
}

export function buildProvenanceEventsFileName(record) {
	const base = sanitizeFileNameSegment(record?.inventoryNumber || record?.title || 'object');
	return `${base}-provenance-events-${nowDateStamp()}.csv`;
}

export function exportProvenanceEventsCsv({ record, linkedEvents }) {
	const csv = buildProvenanceEventsCsv(linkedEvents);
	downloadText(csv, buildProvenanceEventsFileName(record), 'text/csv;charset=utf-8');
}

// ---------------------------------------------------------------------------
// Provenance events (JSON) — array of linked events.
// ---------------------------------------------------------------------------

// Removes every id field (both the `*Ids` arrays and bare ids like `eventId`,
// `objectId`, and nested `id` inside expanded objects). The expanded versions
// (sourceActors, targetActors, references, …) are kept as the single source
// of truth — never duplicated next to their id arrays.
function stripIds(value) {
	if (Array.isArray(value)) {
		return value.map(stripIds);
	}

	if (!value || typeof value !== 'object') {
		return value;
	}

	const result = {};
	for (const [key, entryValue] of Object.entries(value)) {
		if (key === 'id' || key.endsWith('Id') || key.endsWith('Ids')) {
			continue;
		}
		result[key] = stripIds(entryValue);
	}
	return result;
}

function cleanEventForJson(event) {
	if (!event || typeof event !== 'object') {
		return event;
	}

	// Drop computed enrichment duplicates and per-role arrays:
	// - `object`/`objects` repeat the object itself (redundant in an export
	//   scoped to one object)
	// - `actorGroups` and the per-role `sourceActors`/`targetActors`/
	//   `intermediateActors` arrays are all redundant with the combined
	//   `actors` field (which carries roles/roleLabels)
	// - `createdAt`/`updatedAt` are internal metadata
	// - `eventDateFilterStart`/`eventDateFilterEnd` are precomputed sort
	//   columns derived from `eventDateEdtf`
	const {
		object,
		objects,
		actorGroups,
		sourceActors,
		targetActors,
		intermediateActors,
		createdAt,
		updatedAt,
		eventDateFilterStart,
		eventDateFilterEnd,
		...rest
	} = event;

	const cleaned = stripIds(rest);

	// `actors` entries carry redundant `roleLabels` ("Source", "Target") next
	// to `roles` ("source", "target"). Keep only the short role keys.
	if (Array.isArray(cleaned.actors)) {
		cleaned.actors = cleaned.actors.map(({ roleLabels, ...actor }) => actor);
	}

	return cleaned;
}

export function buildProvenanceEventsJson(linkedEvents) {
	const cleaned = (Array.isArray(linkedEvents) ? linkedEvents : []).map(cleanEventForJson);
	return JSON.stringify(cleaned, null, 2);
}

export function buildProvenanceEventsJsonFileName(record) {
	const base = sanitizeFileNameSegment(record?.inventoryNumber || record?.title || 'object');
	return `${base}-provenance-events-${nowDateStamp()}.json`;
}

export function exportProvenanceEventsJson({ record, linkedEvents }) {
	const json = buildProvenanceEventsJson(linkedEvents);
	downloadText(
		json,
		buildProvenanceEventsJsonFileName(record),
		'application/json;charset=utf-8'
	);
}
