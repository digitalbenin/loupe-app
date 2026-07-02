import { getProjectRecentItems } from '$lib/api/projects.js';

export async function load({ params }) {
	const recentResult = await getProjectRecentItems(params.projectId);

	return {
		projectId: params.projectId,
		recent: recentResult.data ?? {},
		recentError: recentResult.error
	};
}
