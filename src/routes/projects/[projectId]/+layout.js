import { error } from '@sveltejs/kit';

import { getProject } from '$lib/utils/projects.js';

export async function load({ params }) {
	const projectResult = await getProject(params.projectId);

	if (!projectResult.data) {
		throw error(404, 'Project not found');
	}

	return {
		projectId: params.projectId,
		project: projectResult.data
	};
}
