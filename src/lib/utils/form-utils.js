import { normalizeUrlListValue } from '$lib/utils/payload.js';

export function jsonValueToEntries(value) {
	if (Array.isArray(value)) {
		return value;
	}

	if (!value || typeof value !== 'object') {
		return [];
	}

	return Object.entries(value).map(([key, nextValue]) => ({
		id: crypto.randomUUID(),
		key,
		value: String(nextValue ?? '')
	}));
}

export function urlListValueToEntries(value) {
	return normalizeUrlListValue(value).map((entry) => ({
		id: crypto.randomUUID(),
		value: entry
	}));
}
