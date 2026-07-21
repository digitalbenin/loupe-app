import { countProjectObjects, getProjectMediaSize } from '$lib/api/projects.js';

export async function load({ params }) {
	const [objectCountResult, mediaSizeResult] = await Promise.all([
		countProjectObjects(params.projectId),
		getProjectMediaSize(params.projectId)
	]);

	return {
		projectId: params.projectId,
		objectCount: objectCountResult.data ?? 0,
		mediaSize: mediaSizeResult.data ?? 0
	};
}