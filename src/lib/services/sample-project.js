// Homepage sample project: creates a project and imports it from the bundled zip.

import { createEntity, deleteProject } from '$lib/api/entity-lifecycle.js';
import {
	importResearchSeedRecords,
	loadBundleManifest,
	loadResearchBundle,
	readBundleJsonEntry
} from '$lib/services/research-seed.js';

const SAMPLE_BUNDLE_PATH = 'static/import-samples/sample-project.zip';
const SAMPLE_BUNDLE_FETCH_PATH = '/import-samples/sample-project.zip';
const SAMPLE_BUNDLE_MANIFEST_PATH = 'static/import-samples/sample-project.manifest.json';
const SAMPLE_BUNDLE_MANIFEST_FETCH_PATH = '/import-samples/sample-project.manifest.json';
const SAMPLE_DATA_ENTRY = 'data.json';

export const SAMPLE_PROJECT_TITLE = 'Provenance research sample';
export const SAMPLE_PROJECT_DESCRIPTION =
	'A ready-made example project with objects, provenance events, actors and images.';

// Reads the sidecar manifest instead of the zip, so the card needs no download.
export async function getSampleProjectSummary() {
	const manifest = await loadBundleManifest(SAMPLE_BUNDLE_MANIFEST_FETCH_PATH);
	const summary = manifest?.summary ?? null;

	return {
		title: SAMPLE_PROJECT_TITLE,
		bundlePath: SAMPLE_BUNDLE_PATH,
		bundleManifestPath: SAMPLE_BUNDLE_MANIFEST_PATH,
		bundleImages: manifest?.imageCount ?? 0,
		bundleGeneratedAt: manifest?.generatedAt ?? null,
		objects: Number(summary?.objects ?? 0),
		rawProvenanceEvents: Number(summary?.rawProvenanceEvents ?? 0),
		institutions: Number(summary?.institutions ?? 0),
		actors: Number(summary?.actors ?? 0),
		events: Number(summary?.events ?? 0)
	};
}

export async function createSampleProject({ onProgress = null } = {}) {
	onProgress?.({ label: 'Loading sample project', detail: '', percent: 0 });

	// Uses createEntity (not createProject): only the lifecycle supplies id + timestamps.
	const projectResult = await createEntity('projects', {
		title: SAMPLE_PROJECT_TITLE,
		description: SAMPLE_PROJECT_DESCRIPTION
	});

	if (projectResult.error) {
		throw new Error(projectResult.error);
	}

	const project = projectResult.data;

	try {
		const bundle = await loadResearchBundle(SAMPLE_BUNDLE_FETCH_PATH);

		if (!bundle) {
			throw new Error(`Unable to load the sample project bundle from ${SAMPLE_BUNDLE_PATH}.`);
		}

		const sourceRecords = await readBundleJsonEntry(bundle.archive, SAMPLE_DATA_ENTRY);

		if (!Array.isArray(sourceRecords) || !sourceRecords.length) {
			throw new Error('The sample project bundle contains no records.');
		}

		const counts = await importResearchSeedRecords({
			projectId: project.id,
			sourceRecords,
			bundledImages: bundle.images,
			onProgress
		});

		return { project, ...counts };
	} catch (error) {
		// Never leave a half-populated project behind.
		await deleteProject(project.id);
		throw error;
	}
}
