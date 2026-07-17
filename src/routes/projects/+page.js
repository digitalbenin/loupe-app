import { listProjectsWithCounts } from '$lib/api/projects.js';

export async function load() {
	const projectsResult = await listProjectsWithCounts();

	return {
		projects: projectsResult.data ?? [],
		projectsError: projectsResult.error
	};
}
