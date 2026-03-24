import { getObjectImportDefinition } from '$lib/utils/object-import.js';

export function load({ params }) {
	return {
		projectId: params.projectId,
		importDefinition: getObjectImportDefinition()
	};
}