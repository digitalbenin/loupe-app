import { EVENT_TYPE_OPTIONS, EVENT_TYPE_VALUES, LEGACY_EVENT_TYPE_LABELS } from '$lib/config/event-types.js';
import { getEntityConfig } from '$lib/config/entities.js';
import { createRecords } from '$lib/db/queries.js';
import { normalizeMediaEntries } from '$lib/services/assets.js';
import { validateEdtfValue } from '$lib/utils/edtf.js';
import { normalizeOptionalValue, now } from '$lib/utils/payload.js';

export const IMPORTABLE_ENTITIES = ['objects', 'actors', 'events', 'references'];

const RESERVED_HEADERS = new Set([
	'id',
	'projectId',
	'createdAt',
	'updatedAt',
	'metadata',
	'importMedia'
]);

const EVENT_TYPE_LOOKUP = new Map(
	[
		...Object.entries(LEGACY_EVENT_TYPE_LABELS),
		...EVENT_TYPE_OPTIONS.flatMap(({ title, value }) => [[value, value], [title, value]])
	].map(([label, value]) => [label.toLowerCase(), value])
);

const DROP_EXTRA_HEADERS_ENTITIES = new Set(['actors', 'events', 'references']);
const NON_IMPORTABLE_HEADERS_BY_ENTITY = {
	objects: new Set(['ownerId'])
};

const ENTITY_IMPORT_CONFIG = {
	objects: {
		label: 'Objects',
		singular: 'object',
		titleField: 'title',
		allowsCustomFields: true,
		optionalFields: ['media'],
		previewColumns: ['title', 'inventoryNumber', 'link', 'importMedia', 'metadata'],
		notes: [
			'Use one row per object.',
			'Include every standard object column in the header.',
			'Additional columns are imported as custom metadata.',
			'Use semicolons in the media column to separate filenames.'
		]
	},
	actors: {
		label: 'Actors',
		singular: 'actor',
		titleField: 'name',
		allowsCustomFields: false,
		previewColumns: ['name', 'description', 'viafId', 'wikidataId', 'links'],
		notes: [
			'Use one row per actor.',
			'Include every standard actor column in the header.',
			'Additional columns are not supported.',
			'Use the pipe character (|) to separate multiple URLs in the links column.'
		]
	},
	events: {
		label: 'Events',
		singular: 'event',
		titleField: 'title',
		allowsCustomFields: false,
		previewColumns: [
			'title',
			'type',
			'dateEdtf',
			'locationStart',
			'locationEnd',
			'description',
			'notes',
			'price',
			'currency'
		],
		notes: [
			'Use one row per event.',
			'Include every standard event column in the header.',
			'Additional columns are not supported.',
			'Unsupported type values are imported as unknown.'
		],
		allowedValues: EVENT_TYPE_VALUES
	},
	references: {
		label: 'References',
		singular: 'reference',
		titleField: 'title',
		allowsCustomFields: false,
		optionalFields: ['media'],
		previewColumns: ['title', 'link', 'description', 'importMedia'],
		notes: [
			'Use one row per reference.',
			'Include every standard reference column in the header.',
			'Additional columns are not supported.',
			'Use semicolons in the media column to separate filenames.'
		]
	}
};

function getStandardFields(entity) {
	const config = getEntityConfig(entity);

	if (!config) {
		throw new Error(`Unsupported import entity: ${entity}`);
	}

	return config.fields
		.filter(
			(field) =>
				field.name !== 'id'
				&& field.name !== 'projectId'
				&& field.type !== 'json'
				&& field.type !== 'files'
				&& field.type !== 'entity-select'
		)
		.map((field) => field.name);
}

function normalizeOptionalCell(value) {
	const normalized = normalizeCell(value);
	return normalized || null;
}

function parseDelimitedList(value, delimiter) {
	if (!value) {
		return [];
	}

	return Array.from(
		new Set(
			String(value)
				.split(delimiter)
				.map((entry) => entry.trim())
				.filter(Boolean)
		)
	);
}

function buildMetadata(headers, rowMap, standardFields) {
	return Object.fromEntries(
		headers
			.filter((header) => !standardFields.includes(header))
			.map((header) => [header, normalizeCell(rowMap[header])])
			.filter(([, value]) => value !== '')
	);
}

function parseMediaList(value) {
	return parseDelimitedList(value, ';');
}

function assertValidUrl(value, fieldName) {
	if (value && !URL.canParse(value)) {
		throw new Error(`${fieldName} must be a valid URL.`);
	}
}

function normalizeEventType(value) {
	const normalized = normalizeCell(value).toLowerCase();
	return EVENT_TYPE_LOOKUP.get(normalized) ?? null;
}

function isImportTitleRequired(entity) {
	const titleField = ENTITY_IMPORT_CONFIG[entity]?.titleField;
	const field = getEntityConfig(entity)?.fields.find((entry) => entry.name === titleField);

	return field?.required !== false;
}

function parseObjectRecord(rowMap, headers, standardFields) {
	const link = normalizeOptionalCell(rowMap.link);
	assertValidUrl(link, 'link');

	return {
		title: rowMap.title,
		inventoryNumber: normalizeOptionalCell(rowMap.inventoryNumber),
		link,
		importMedia: parseMediaList(rowMap.media),
		metadata: buildMetadata(headers, rowMap, standardFields)
	};
}

function parseActorRecord(rowMap) {
	const links = parseDelimitedList(rowMap.links, '|');

	for (const link of links) {
		assertValidUrl(link, 'links');
	}

	return {
		name: rowMap.name,
		description: normalizeOptionalCell(rowMap.description),
		viafId: normalizeOptionalCell(rowMap.viafId),
		wikidataId: normalizeOptionalCell(rowMap.wikidataId),
		links
	};
}

function parseEventRecord(rowMap) {
	const type = normalizeEventType(rowMap.type) ?? 'unknown';

	const dateEdtf = normalizeOptionalCell(rowMap.dateEdtf);
	if (dateEdtf) {
		const validation = validateEdtfValue(dateEdtf);
		if (!validation.isValid) {
			throw new Error(validation.error || 'dateEdtf must be a valid EDTF value.');
		}
	}

	return {
		title: normalizeOptionalCell(rowMap.title) ?? '',
		type,
		dateEdtf,
		locationStart: normalizeOptionalCell(rowMap.locationStart),
		locationEnd: normalizeOptionalCell(rowMap.locationEnd),
		description: normalizeOptionalCell(rowMap.description),
		notes: normalizeOptionalCell(rowMap.notes),
		price: normalizeOptionalCell(rowMap.price),
		currency: normalizeOptionalCell(rowMap.currency)
	};
}

function parseReferenceRecord(rowMap) {
	const link = normalizeOptionalCell(rowMap.link);
	assertValidUrl(link, 'link');

	return {
		title: rowMap.title,
		link,
		description: normalizeOptionalCell(rowMap.description),
		importMedia: parseMediaList(rowMap.media)
	};
}

function parseRecordByEntity(entity, rowMap, headers, standardFields) {
	if (entity === 'objects') {
		return parseObjectRecord(rowMap, headers, standardFields);
	}

	if (entity === 'actors') {
		return parseActorRecord(rowMap);
	}

	if (entity === 'events') {
		return parseEventRecord(rowMap);
	}

	if (entity === 'references') {
		return parseReferenceRecord(rowMap);
	}

	throw new Error(`Unsupported import entity: ${entity}`);
}

function buildFieldLabels(entity) {
	const config = getEntityConfig(entity);
	const labels = Object.fromEntries(config.fields.map((field) => [field.name, field.label]));
	labels.media = 'Media';
	labels.importMedia = 'Import Media';
	labels.metadata = 'Custom Data';
	return labels;
}

export function getEntityImportDefinition(entity) {
	const config = ENTITY_IMPORT_CONFIG[entity];

	if (!config) {
		throw new Error(`Unsupported import entity: ${entity}`);
	}

	const standardFields = getStandardFields(entity);
	const optionalFields = config.optionalFields ?? [];

	return {
		entity,
		label: config.label,
		singular: config.singular,
		standardFields,
		optionalFields,
		allowedHeaders: [...standardFields, ...optionalFields],
		requiredFields: standardFields,
		sampleHeader: [...standardFields, ...optionalFields].join(','),
		allowsCustomFields: config.allowsCustomFields,
		previewColumns: config.previewColumns,
		fieldLabels: buildFieldLabels(entity),
		notes: config.notes,
		allowedValues: config.allowedValues ?? []
	};
}

export function getEntityImportDefinitions() {
	return Object.fromEntries(
		IMPORTABLE_ENTITIES.map((entity) => [entity, getEntityImportDefinition(entity)])
	);
}

const SAMPLE_VALUES = {
	objects: { title: 'Mona Lisa', inventoryNumber: 'INV-779', link: 'https://example.org/mona-lisa', media: 'photo.jpg' },
	actors: { name: 'Leonardo da Vinci', description: 'Italian Renaissance painter', viafId: 'https://viaf.org/viaf/24698787', wikidataId: 'Q762', links: 'https://en.wikipedia.org/wiki/Leonardo_da_Vinci' },
	events: { title: 'Acquisition by the Louvre', type: 'acquisition', dateEdtf: '1797', locationStart: 'Paris', locationEnd: 'Paris', description: 'Acquired during the Napoleonic campaigns', notes: 'Purchased from the heirs', price: '1500', currency: 'FRF' },
	references: { title: 'Smith 2020', link: 'https://example.org/smith2020', description: 'A comprehensive study on Renaissance painting provenance', media: 'smith2020.pdf' }
};

export function generateSampleCsv(entity) {
	const definition = getEntityImportDefinition(entity);
	const headers = definition.allowedHeaders;
	const sample = SAMPLE_VALUES[entity] ?? {};

	const headerRow = headers.join(',');
	const sampleRow = headers.map((h) => {
		const val = sample[h];
		return val != null && val.includes(',') ? `"${val}"` : (val ?? '');
	}).join(',');

	return `${headerRow}\n${sampleRow}\n`;
}

function stripBom(value) {
	return value.replace(/^\uFEFF/, '');
}

function normalizeHeader(value) {
	return stripBom(String(value ?? '').trim());
}

function normalizeCell(value) {
	return String(value ?? '').trim();
}

function parseCsvRows(source) {
	const rows = [];
	let currentRow = [];
	let currentValue = '';
	let insideQuotes = false;

	for (let index = 0; index < source.length; index += 1) {
		const char = source[index];
		const nextChar = source[index + 1];

		if (char === '"') {
			if (insideQuotes && nextChar === '"') {
				currentValue += '"';
				index += 1;
			} else {
				insideQuotes = !insideQuotes;
			}
			continue;
		}

		if (char === ',' && !insideQuotes) {
			currentRow.push(currentValue);
			currentValue = '';
			continue;
		}

		if ((char === '\n' || char === '\r') && !insideQuotes) {
			if (char === '\r' && nextChar === '\n') {
				index += 1;
			}

			currentRow.push(currentValue);
			rows.push(currentRow);
			currentRow = [];
			currentValue = '';
			continue;
		}

		currentValue += char;
	}

	if (insideQuotes) {
		throw new Error('CSV contains an unterminated quoted value.');
	}

	if (currentValue.length > 0 || currentRow.length > 0) {
		currentRow.push(currentValue);
		rows.push(currentRow);
	}

	return rows;
}

export function parseEntityImportCsv(entity, source) {
	const importDefinition = getEntityImportDefinition(entity);
	const standardFields = importDefinition.standardFields;
	const allowedHeaders = importDefinition.allowedHeaders;
	const csvSource = stripBom(String(source ?? ''));

	if (!csvSource.trim()) {
		throw new Error('The CSV file is empty.');
	}

	const rows = parseCsvRows(csvSource).filter((row) => row.some((value) => String(value).trim() !== ''));

	if (rows.length < 2) {
		throw new Error(
			`The CSV must include a header row and at least one ${importDefinition.singular} row.`
		);
	}

	const headers = rows[0].map(normalizeHeader);
	const emptyHeaders = headers.filter((header) => !header);

	if (emptyHeaders.length) {
		throw new Error('The CSV header contains one or more empty column names.');
	}

	const duplicates = headers.filter((header, index) => headers.indexOf(header) !== index);

	if (duplicates.length) {
		throw new Error(`The CSV header contains duplicate columns: ${Array.from(new Set(duplicates)).join(', ')}`);
	}

	const missingFields = standardFields.filter((field) => !headers.includes(field));

	if (missingFields.length) {
		throw new Error(`Missing required columns: ${missingFields.join(', ')}`);
	}

	const unexpectedHeaders = headers.filter((header) => !allowedHeaders.includes(header));
	const explicitlyDisallowedHeaders = headers.filter((header) =>
		NON_IMPORTABLE_HEADERS_BY_ENTITY[entity]?.has(header)
	);

	if (explicitlyDisallowedHeaders.length) {
		throw new Error(
			`Unsupported columns for ${importDefinition.label.toLowerCase()}: ${explicitlyDisallowedHeaders.join(', ')}`
		);
	}

	if (!importDefinition.allowsCustomFields && unexpectedHeaders.length && !DROP_EXTRA_HEADERS_ENTITIES.has(entity)) {
		throw new Error(
			`Unexpected columns for ${importDefinition.label.toLowerCase()}: ${unexpectedHeaders.join(', ')}`
		);
	}

	const reservedHeaders = headers.filter(
		(header) => RESERVED_HEADERS.has(header) && !standardFields.includes(header)
	);

	if (reservedHeaders.length) {
		throw new Error(
			`Reserved columns cannot be imported directly: ${Array.from(new Set(reservedHeaders)).join(', ')}`
		);
	}

	const records = [];
	const rowErrors = [];

	for (const [rowIndex, row] of rows.slice(1).entries()) {
		const rowNumber = rowIndex + 2;

		if (row.length > headers.length) {
			rowErrors.push(`Row ${rowNumber} has more values than the header defines.`);
			continue;
		}

		const rowMap = Object.fromEntries(
			headers.map((header, headerIndex) => [header, normalizeCell(row[headerIndex] ?? '')])
		);

		if (isImportTitleRequired(entity) && !rowMap[ENTITY_IMPORT_CONFIG[entity].titleField]) {
			rowErrors.push(
				`Row ${rowNumber} is missing ${ENTITY_IMPORT_CONFIG[entity].titleField}.`
			);
			continue;
		}

		try {
			records.push({
				rowNumber,
				...parseRecordByEntity(entity, rowMap, headers, standardFields),
				source: rowMap
			});
		} catch (error) {
			rowErrors.push(`Row ${rowNumber}: ${error instanceof Error ? error.message : String(error)}`);
		}
	}

	if (!records.length && !rowErrors.length) {
		throw new Error(`No importable ${importDefinition.label.toLowerCase()} rows were found in the CSV file.`);
	}

	return {
		entity,
		headers,
		standardFields,
		customFields: importDefinition.allowsCustomFields
			? headers.filter((header) => !allowedHeaders.includes(header))
			: [],
		previewColumns: importDefinition.previewColumns,
		records,
		rowErrors
	};
}

// CSV import orchestration: turn parsed records into DB-shaped rows and
// batch-insert them. The per-entity payload shape lives in
// `buildImportedEntityPayload`. The batch insert is a thin wrapper around
// the generic `createRecords` primitive in `api/records.js`.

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

	return createRecords(entity, payload);
}

export async function importObjectRecords(projectId, records) {
	return importEntityRecords(projectId, 'objects', records);
}