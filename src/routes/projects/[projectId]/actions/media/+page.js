import { listObjects } from '$lib/api/objects.js';
import { listReferences } from '$lib/api/references.js';

export async function load({ params }) {
	const [objectsResult, referencesResult] = await Promise.all([
		listObjects(params.projectId),
		listReferences(params.projectId)
	]);

	return {
		projectId: params.projectId,
		recordsByEntity: {
			objects: objectsResult.data ?? [],
			references: referencesResult.data ?? []
		},
		errorsByEntity: {
			objects: objectsResult.error,
			references: referencesResult.error
		}
	};
}