import { listObjects } from '$lib/utils/objects.js';

export async function load({ params }) {
	const objectsResult = await listObjects(params.projectId);

	return {
		projectId: params.projectId,
		objects: objectsResult.data ?? [],
		objectsError: objectsResult.error
	};
}