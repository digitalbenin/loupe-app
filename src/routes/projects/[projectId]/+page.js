import { getProjectRecentItems } from '$lib/utils/projects.js';

export async function load({ params }) {
	const recentResult = await getProjectRecentItems(params.projectId);

	return {
		projectId: params.projectId,
		recent: recentResult.data ?? {},
		recentError: recentResult.error
	};
}
