import { listProjects } from '$lib/utils/projects.js';

export async function load() {
	const projectsResult = await listProjects();

	return {
		projects: projectsResult.data ?? [],
		projectsError: projectsResult.error
	};
}
