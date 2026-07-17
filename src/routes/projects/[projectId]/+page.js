import {
	countProjectObjects,
	countProjectEvents,
	countProjectActors,
	countProjectReferences,
	getProjectRecentObjects
} from '$lib/api/projects.js';

export async function load({ params }) {
	const [objectsResult, eventsResult, actorsResult, referencesResult, recentObjectsResult] =
		await Promise.all([
			countProjectObjects(params.projectId),
			countProjectEvents(params.projectId),
			countProjectActors(params.projectId),
			countProjectReferences(params.projectId),
			getProjectRecentObjects(params.projectId, 5)
		]);

	return {
		projectId: params.projectId,
		objectsCount: objectsResult.data ?? 0,
		eventsCount: eventsResult.data ?? 0,
		actorsCount: actorsResult.data ?? 0,
		referencesCount: referencesResult.data ?? 0,
		recentObjects: recentObjectsResult.data ?? []
	};
}
