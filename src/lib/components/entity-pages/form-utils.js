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

export function urlListValueToText(value) {
	if (Array.isArray(value)) {
		return value.map((entry) => String(entry ?? '').trim()).filter(Boolean).join('\n');
	}

	if (value && typeof value === 'object') {
		return Object.values(value)
			.map((entry) => String(entry ?? '').trim())
			.filter(Boolean)
			.join('\n');
	}

	return typeof value === 'string' ? value : '';
}