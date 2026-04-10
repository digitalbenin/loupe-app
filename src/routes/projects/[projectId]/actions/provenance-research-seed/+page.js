import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';

import { getProvenanceResearchSeedSummary } from '$lib/dev/provenance-research-seed.js';
import { getProjectSummary } from '$lib/utils/projects.js';

export async function load({ params }) {
	if (!dev) {
		throw error(404, 'Not found');
	}

	const [seedSummary, projectSummaryResult] = await Promise.all([
		getProvenanceResearchSeedSummary(),
		getProjectSummary(params.projectId)
	]);

	if (projectSummaryResult.error) {
		throw error(500, projectSummaryResult.error);
	}

	return {
		projectId: params.projectId,
		seedSummary,
		projectSummary: projectSummaryResult.data
	};
}