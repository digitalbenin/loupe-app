import encodeAvif from '@jsquash/avif/encode';
import decodeJpeg from '@jsquash/jpeg/decode';
import { decode as decodePng } from '@jsquash/png';
import resize from '@jsquash/resize';
import { createWorker } from 'opfs-worker';

let fileSystemPromise;

function getFileSystem() {
	if (!fileSystemPromise) {
		fileSystemPromise = createWorker({ root: '/db-provenance-tool' });
	}

	return fileSystemPromise;
}

async function decodeImage(file) {
	const buffer = await file.arrayBuffer();

	if (file.type === 'image/png') {
		return decodePng(buffer);
	}

	if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
		return decodeJpeg(buffer);
	}

	if (file.type === 'image/avif') {
		const response = await import('@jsquash/avif/decode');
		return response.default(buffer);
	}

	throw new Error(`Unsupported image type: ${file.type}`);
}

function buildAssetPath({ projectId, entity, recordId, index, extension }) {
	return `/projects/${projectId}/${entity}/${recordId}/asset-${index + 1}.${extension}`;
}

export async function processAndStoreImages(files, { projectId, entity, recordId }) {
	if (!files?.length) {
		return [];
	}

	const fs = await getFileSystem();
	const storedPaths = [];

	await fs.mkdir(`/projects/${projectId}/${entity}/${recordId}`, { recursive: true });

	for (const [index, file] of files.entries()) {
		if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
			const extension =
				file.name.split('.').pop() || (file.type.startsWith('video/') ? 'mp4' : 'mp3');
			const buffer = await file.arrayBuffer();
			const assetPath = buildAssetPath({ projectId, entity, recordId, index, extension });
			await fs.writeFile(assetPath, new Uint8Array(buffer));
			storedPaths.push(assetPath);
		} else {
			const imageData = await decodeImage(file);
			const longestSide = Math.max(imageData.width, imageData.height);
			const scale = longestSide > 1800 ? 1800 / longestSide : 1;
			const nextWidth = Math.max(1, Math.round(imageData.width * scale));
			const nextHeight = Math.max(1, Math.round(imageData.height * scale));
			const resized = await resize(imageData, { width: nextWidth, height: nextHeight });
			const avifBuffer = await encodeAvif(resized, {
				quality: 60,
				effort: 4
			});
			const assetPath = buildAssetPath({ projectId, entity, recordId, index, extension: 'avif' });
			await fs.writeFile(assetPath, new Uint8Array(avifBuffer));
			storedPaths.push(assetPath);
		}
	}

	return storedPaths;
}

export async function readAsset(path) {
	const fs = await getFileSystem();
	return fs.readFile(path, 'binary');
}
