import { getEntityConfig } from '$lib/config/entities.js';

const OBJECT_ENTITY = 'objects';
const RESERVED_HEADERS = new Set([
	'id',
	'projectId',
	'createdAt',
	'updatedAt',
	'metadata',
	'importMedia'
]);

function getStandardFields() {
	const config = getEntityConfig(OBJECT_ENTITY);

	return config.fields
		.filter((field) => field.name !== 'id' && field.name !== 'projectId' && field.type !== 'json')
		.map((field) => field.name);
}

export function getObjectImportDefinition() {
	const standardFields = getStandardFields();

	return {
		standardFields,
		requiredFields: standardFields,
		sampleHeader: standardFields.join(','),
		mediaHelp: 'Use semicolons in the media column to separate filenames.'
	};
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

function buildMetadata(headers, rowMap, standardFields) {
	return Object.fromEntries(
		headers
			.filter((header) => !standardFields.includes(header))
			.map((header) => [header, normalizeCell(rowMap[header])])
			.filter(([, value]) => value !== '')
	);
}

function parseMediaList(value) {
	if (!value) {
		return [];
	}

	return Array.from(
		new Set(
			value
				.split(';')
				.map((entry) => entry.trim())
				.filter(Boolean)
		)
	);
}

export function parseObjectImportCsv(source) {
	const standardFields = getStandardFields();
	const csvSource = stripBom(String(source ?? ''));

	if (!csvSource.trim()) {
		throw new Error('The CSV file is empty.');
	}

	const rows = parseCsvRows(csvSource).filter((row) => row.some((value) => String(value).trim() !== ''));

	if (rows.length < 2) {
		throw new Error('The CSV must include a header row and at least one object row.');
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

		if (!rowMap.title) {
			rowErrors.push(`Row ${rowNumber} is missing a title.`);
			continue;
		}

		const metadata = buildMetadata(headers, rowMap, standardFields);

		records.push({
			rowNumber,
			title: rowMap.title,
			inventoryNumber: rowMap.inventoryNumber || null,
			link: rowMap.link || null,
			importMedia: parseMediaList(rowMap.media),
			metadata,
			source: rowMap
		});
	}

	if (!records.length && !rowErrors.length) {
		throw new Error('No importable object rows were found in the CSV file.');
	}

	return {
		headers,
		standardFields,
		customFields: headers.filter((header) => !standardFields.includes(header)),
		records,
		rowErrors
	};
}