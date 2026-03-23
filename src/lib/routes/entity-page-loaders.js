import { error } from '@sveltejs/kit';

import {
	getEntityConfig,
	getEntityLoadContext,
	getEntityOperations,
	isValidEntity
} from '$lib/entities/registry.js';

function validateProjectEntity(entity) {
	if (!isValidEntity(entity)) {
		throw error(404, 'Unknown entity');
	}

	const config = getEntityConfig(entity);
	if (!config.projectScoped) {
		throw error(404, 'Unknown entity');
	}

	return config;
}

export function createEntityListLoad(entity) {
	return async function load({ params }) {
		const projectId = params.projectId;
		const config = validateProjectEntity(entity);
		const operations = getEntityOperations(entity);
		const context = await getEntityLoadContext(entity, projectId);
		const result = await operations.list(projectId);

		return {
			entity,
			projectId,
			config,
			records: result.data ?? [],
			listError: result.error,
			...context
		};
	};
}

export function createEntityCreateLoad(entity) {
	return async function load({ params }) {
		const projectId = params.projectId;
		const config = validateProjectEntity(entity);
		const context = await getEntityLoadContext(entity, projectId);

		return {
			entity,
			projectId,
			config,
			...context
		};
	};
}

export function createEntityDetailLoad(entity) {
	return async function load({ params }) {
		const projectId = params.projectId;
		const config = validateProjectEntity(entity);
		const operations = getEntityOperations(entity);
		const context = await getEntityLoadContext(entity, projectId);

		const [recordResult, linkedResult] = await Promise.all([
			operations.get(params.id, projectId),
			operations.linked
				? operations.linked(params.id, projectId)
				: Promise.resolve({ data: null, error: null })
		]);

		if (!recordResult.data) {
			throw error(404, `${config.singular} not found`);
		}

		return {
			entity,
			projectId,
			config,
			record: recordResult.data,
			recordError: recordResult.error,
			linkedData: linkedResult.data,
			linkedDataError: linkedResult.error,
			...context
		};
	};
}
