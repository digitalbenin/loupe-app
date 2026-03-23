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