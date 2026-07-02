import { error } from '@sveltejs/kit';

import { countRecords } from '$lib/db/queries.js';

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
	return async function load({ params, url }) {
		const projectId = params.projectId;
		const config = validateProjectEntity(entity);
		const operations = getEntityOperations(entity);
		const pageSize = 10;
		const search = url.searchParams.get('q')?.trim() ?? '';
		const requestedPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
		const countResult = await countRecords(entity, projectId, { search });
		const totalRecords = countResult.data ?? 0;
		const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
		const currentPage =
			Number.isFinite(requestedPage) && requestedPage > 0
				? Math.min(requestedPage, totalPages)
				: 1;
		const result = await operations.list(projectId, {
			page: currentPage,
			pageSize,
			search,
			includeRelationCounts: true
		});

		return {
			entity,
			projectId,
			config,
			search,
			records: result.data ?? [],
			listError: result.error,
			pagination: {
				currentPage,
				pageSize,
				totalRecords,
				totalPages
			}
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
