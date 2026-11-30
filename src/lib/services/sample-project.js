// Homepage sample project: creates a project and imports it from the bundled zip.

import { importProjectBackup } from '$lib/api/backup.js';
import { createEntity, deleteProject } from '$lib/api/entity-lifecycle.js';
import { buildMediaAssetPath, removeProjectAssets, writeAssetBytes } from '$lib/services/assets.js';
import {
	importResearchSeedRecords,
	loadBundleManifest,
	loadResearchBundle,
	readBundleJsonEntry
} from '$lib/services/research-seed.js';
import { toEventDateFilterColumns } from '$lib/utils/edtf.js';
import { now } from '$lib/utils/payload.js';

const SAMPLE_BUNDLE_PATH = 'static/import-samples/sample-project.zip';
const SAMPLE_BUNDLE_FETCH_PATH = '/import-samples/sample-project.zip';
const SAMPLE_BUNDLE_MANIFEST_PATH = 'static/import-samples/sample-project.manifest.json';
const SAMPLE_BUNDLE_MANIFEST_FETCH_PATH = '/import-samples/sample-project.manifest.json';
const SAMPLE_DATA_ENTRY = 'data.json';
const SAMPLE_DATA_FORMAT = 'loupe/sample-project';
const RECORD_GROUPS = ['actors', 'events', 'references', 'objects', 'objectEvents'];

export const SAMPLE_PROJECT_TITLE = 'Provenance research sample';
export const SAMPLE_PROJECT_DESCRIPTION =
	'A ready-made example project with objects, provenance events, actors, sources and images.';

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

	const bundle = await loadResearchBundle(SAMPLE_BUNDLE_FETCH_PATH);
	if (!bundle) {
		throw new Error(`Unable to load the sample project bundle from ${SAMPLE_BUNDLE_PATH}.`);
	}

	const data = await readBundleJsonEntry(bundle.archive, SAMPLE_DATA_ENTRY);
	if (Array.isArray(data) && data.length) {
		return importLegacySample(data, bundle.images, onProgress);
	}
	if (data?.format !== SAMPLE_DATA_FORMAT || data.version !== 1) {
		throw new Error('The sample project bundle contains unsupported project data.');
	}

	return importSampleData(data, bundle.images, onProgress);
}

async function importSampleData({ data, imageCount }, images, onProgress) {
	if (!RECORD_GROUPS.every((key) => Array.isArray(data?.[key])) || !data.objects.length) {
		throw new Error('The sample project bundle is missing project records.');
	}
	if (imageCount !== images.size) {
		throw new Error('The sample project bundle is missing image files.');
	}

	const timestamp = now();
	const records = Object.fromEntries(
		RECORD_GROUPS.map((key) => [
			key,
			data[key].map((row) => ({ createdAt: timestamp, updatedAt: timestamp, ...row }))
		])
	);
	for (const event of records.events) {
		Object.assign(event, toEventDateFilterColumns(event.dateEdtf));
	}

	let projectId;
	let bundledImages = 0;
	try {
		const result = await importProjectBackup(
			{
				project: { title: SAMPLE_PROJECT_TITLE, description: SAMPLE_PROJECT_DESCRIPTION },
				data: records
			},
			{
				onProgress,
				async prepareAssets({ project, objects }) {
					projectId = project.id;
					const objectByInventory = new Map(objects.map((row) => [row.inventoryNumber, row]));
					for (const [key, image] of images) {
						const object = objectByInventory.get(key);
						if (!object) {
							throw new Error(`Bundled image has no object with inventory number ${key}.`);
						}

						const assetPath = buildMediaAssetPath({
							projectId,
							entity: 'objects',
							recordId: object.id,
							index: 0,
							extension: image.extension,
							originalName: key
						});
						await writeAssetBytes(assetPath, await image.entry.async('uint8array'));
						object.media = [{ url: assetPath, remote: false, sourceUrl: object.media[0]?.url }];
						bundledImages += 1;

						if (bundledImages % 10 === 0 || bundledImages === images.size) {
							onProgress?.({
								label: 'Copying images',
								detail: `${bundledImages} / ${images.size} images`,
								percent: Math.round((bundledImages / images.size) * 35)
							});
						}
					}
				}
			}
		);
		if (result.error) throw new Error(result.error);

		return {
			project: result.data,
			objects: records.objects.length,
			events: records.events.length,
			actors: records.actors.length,
			references: records.references.length,
			objectEvents: records.objectEvents.length,
			bundledImages
		};
	} catch (error) {
		if (projectId) await removeProjectAssets(projectId);
		throw error;
	}
}

async function importLegacySample(sourceRecords, images, onProgress) {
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
		const counts = await importResearchSeedRecords({
			projectId: project.id,
			sourceRecords,
			bundledImages: images,
			onProgress
		});

		return { project, ...counts };
	} catch (error) {
		// Never leave a half-populated project behind.
		await deleteProject(project.id);
		throw error;
	}
}
