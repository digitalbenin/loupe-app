import { listProjectsWithCounts } from '$lib/api/projects.js';
import { getSampleProjectSummary } from '$lib/services/sample-project.js';

export async function load() {
	const [projectsResult, sampleSummary] = await Promise.all([
		listProjectsWithCounts(),
		getSampleProjectSummary()
	]);

	return {
		projects: projectsResult.data ?? [],
		projectsError: projectsResult.error,
		sampleSummary
	};
}
