// Pure payload normalization helpers. These are the rules for converting
// raw form input into the shape that the database expects. No I/O, no
// database access, no global state. Anything that needs to be tested
// in isolation lives here.

import { normalizeEdtfValue } from './edtf.js';

export function parseJsonField(value, fallback) {
	if (Array.isArray(value)) {
		const entries = value.filter((entry) => entry?.key || entry?.value);
		if (!entries.length) {
			return fallback;
		}

		return Object.fromEntries(entries.map((entry) => [entry.key, entry.value]));
	}

	if (value && typeof value === 'object') {
		return Object.keys(value).length ? value : fallback;
	}

	if (!value?.trim()) {
		return fallback;
	}

	return JSON.parse(value);
}

export function normalizeOptionalValue(value, { preserveEmptyString = false } = {}) {
	if (typeof value === 'string') {
		const trimmed = value.trim();
		return trimmed || (preserveEmptyString ? '' : null);
	}

	return value ? value : null;
}

export function normalizeStringArray(values) {
	if (!Array.isArray(values)) {
		const single = String(values ?? '').trim();
		return single ? [single] : [];
	}

	return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
}


export function normalizeUrlListValue(value) {
	const items = Array.isArray(value)
		? value
		: typeof value === 'string'
			? value.split(/\r?\n/)
			: value && typeof value === 'object'
				? Object.values(value)
				: [];

	return Array.from(
		new Set(
			items
				.map((entry) =>
					normalizeOptionalValue(typeof entry === 'string' ? entry : entry?.value)
				)
				.filter(Boolean)
		)
	);
}

export function normalizeFieldValue(field, value) {
	if (field.type === 'json') {
		return parseJsonField(value, {});
	}

	if (field.type === 'url-list') {
		return normalizeUrlListValue(value);
	}

	if (field.type === 'entity-select') {
		return normalizeOptionalValue(value);
	}

	if (field.type === 'select') {
		return normalizeOptionalValue(value);
	}

	if (field.type === 'edtf-interval') {
		return normalizeEdtfValue(value);
	}

	return normalizeOptionalValue(value, {
		preserveEmptyString: field.preserveEmpty === true
	});
}

export function now() {
	return new Date().toISOString();
}
