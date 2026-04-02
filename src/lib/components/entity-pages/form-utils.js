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
	const items = Array.isArray(value)
		? value.map((entry) => (typeof entry === 'string' ? entry : entry?.value))
		: value && typeof value === 'object'
			? Object.values(value).map((entry) => (typeof entry === 'string' ? entry : entry?.value))
			: typeof value === 'string'
				? value.split(/\r?\n/)
				: [];

	return items
		.map((entry) => String(entry ?? '').trim())
		.filter(Boolean)
		.map((entry) => ({
			id: crypto.randomUUID(),
			value: entry
		}));
}
