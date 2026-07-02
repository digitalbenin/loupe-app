import { getEntityImportDefinitions, IMPORTABLE_ENTITIES } from '$lib/services/object-import.js';

export function load({ params }) {
	return {
		projectId: params.projectId,
		importEntities: IMPORTABLE_ENTITIES,
		importDefinitions: getEntityImportDefinitions()
	};
}