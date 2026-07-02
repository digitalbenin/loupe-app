import { listProjects } from '$lib/api/projects.js';

export async function load() {
	const projectsResult = await listProjects();

	return {
		projects: projectsResult.data ?? [],
		projectsError: projectsResult.error
	};
}
