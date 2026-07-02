export function dbResponse(data = null, count = null, error = null) {
	return { data, count, error };
}

export async function wrapDbCall(callback) {
	try {
		const result = await callback();
		const data = result?.data ?? result ?? null;
		const count = result?.count ?? (Array.isArray(data) ? data.length : null);
		return dbResponse(data, count, null);
	} catch (error) {
		return dbResponse(null, null, error instanceof Error ? error.message : String(error));
	}
}

// Note: unwrap and unwrapOrThrow were removed — they were confusing and
// masked a bug where getRelatedRecords (returns a plain array) was passed
// through unwrap, which always fell back to []. Use ?? [] directly instead.
