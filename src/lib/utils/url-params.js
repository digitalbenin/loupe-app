/**
 * Parse a URL search param that was encoded by ssp.array (JSON-encoded arrays).
 * e.g. ?objectId=["a","b"] → ["a","b"]
 * Falls back to repeated-param format for backwards compatibility.
 */
export function readSspArrayParam(searchParams, key) {
	const raw = searchParams.get(key);
	if (!raw) {
		return searchParams
			.getAll(key)
			.map((v) => String(v ?? '').trim())
			.filter(Boolean);
	}
	try {
		const parsed = JSON.parse(raw);
		if (Array.isArray(parsed)) {
			return parsed.filter((v) => typeof v === 'string' && v.trim());
		}
	} catch {
		// Not JSON — single value
	}
	return raw.trim() ? [raw.trim()] : [];
}
