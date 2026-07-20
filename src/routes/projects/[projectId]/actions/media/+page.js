import { listActors } from '$lib/api/actors.js';
import { listObjects } from '$lib/api/objects.js';
import { listReferences } from '$lib/api/references.js';

export async function load({ params }) {
	const [objectsResult, referencesResult, actorsResult] = await Promise.all([
		listObjects(params.projectId),
		listReferences(params.projectId),
		listActors(params.projectId)
	]);

	return {
		projectId: params.projectId,
		recordsByEntity: {
			objects: objectsResult.data ?? [],
			references: referencesResult.data ?? [],
			actors: actorsResult.data ?? []
		},
		errorsByEntity: {
			objects: objectsResult.error,
			references: referencesResult.error,
			actors: actorsResult.error
		}
	};
}