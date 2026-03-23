import { getProjectSummary } from '$lib/utils/projects.js';

export async function load({ params }) {
	const summaryResult = await getProjectSummary(params.projectId);

	return {
		projectId: params.projectId,
		summary: summaryResult.data ?? {},
		summaryError: summaryResult.error
	};
}
