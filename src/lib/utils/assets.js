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

function buildThumbnailPath({ projectId, entity, recordId, index }) {
	return `/projects/${projectId}/${entity}/${recordId}/thumb-${index + 1}.avif`;
}

function createThumbnailSource(imageData) {
	const size = Math.min(imageData.width, imageData.height);
	const offsetX = Math.floor((imageData.width - size) / 2);
	const offsetY = Math.floor((imageData.height - size) / 2);
	const croppedData = new Uint8ClampedArray(size * size * 4);

	for (let y = 0; y < size; y += 1) {
		for (let x = 0; x < size; x += 1) {
			const sourceIndex = ((y + offsetY) * imageData.width + (x + offsetX)) * 4;
			const targetIndex = (y * size + x) * 4;

			croppedData[targetIndex] = imageData.data[sourceIndex];
			croppedData[targetIndex + 1] = imageData.data[sourceIndex + 1];
			croppedData[targetIndex + 2] = imageData.data[sourceIndex + 2];
			croppedData[targetIndex + 3] = imageData.data[sourceIndex + 3];
		}
	}

	return {
		data: croppedData,
		width: size,
		height: size
	};
}

export function getThumbnailAssetPath(path) {
	const match = String(path ?? '').match(/^(.*\/)(asset-(\d+))\.(avif|png|jpe?g|gif|webp)$/i);

	if (!match) {
		return null;
	}

	return `${match[1]}thumb-${match[3]}.avif`;
}

export async function processAndStoreImages(
	files,
	{ projectId, entity, recordId, startIndex = 0, onFileStored = null }
) {
	if (!files?.length) {
		return [];
	}

	const fs = await getFileSystem();
	const storedPaths = [];

	await fs.mkdir(`/projects/${projectId}/${entity}/${recordId}`, { recursive: true });

	for (const [index, file] of files.entries()) {
		const assetIndex = startIndex + index;

		if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
			const extension =
				file.name.split('.').pop() || (file.type.startsWith('video/') ? 'mp4' : 'mp3');
			const buffer = await file.arrayBuffer();
			const assetPath = buildAssetPath({
				projectId,
				entity,
				recordId,
				index: assetIndex,
				extension
			});
			await fs.writeFile(assetPath, new Uint8Array(buffer));
			storedPaths.push(assetPath);
			onFileStored?.({
				file,
				assetPath,
				assetIndex,
				kind: file.type.startsWith('video/') ? 'video' : 'audio'
			});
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
			const thumbnailSource = createThumbnailSource(imageData);
			const thumbnailData = await resize(thumbnailSource, {
				width: 150,
				height: 150
			});
			const thumbnailBuffer = await encodeAvif(thumbnailData, {
				quality: 55,
				effort: 3
			});
			const assetPath = buildAssetPath({
				projectId,
				entity,
				recordId,
				index: assetIndex,
				extension: 'avif'
			});
			const thumbnailPath = buildThumbnailPath({
				projectId,
				entity,
				recordId,
				index: assetIndex
			});
			await fs.writeFile(assetPath, new Uint8Array(avifBuffer));
			await fs.writeFile(thumbnailPath, new Uint8Array(thumbnailBuffer));
			storedPaths.push(assetPath);
			onFileStored?.({
				file,
				assetPath,
				thumbnailPath,
				assetIndex,
				kind: 'image'
			});
		}
	}

	return storedPaths;
}

export async function readAsset(path) {
	const fs = await getFileSystem();
	return fs.readFile(path, 'binary');
}

export async function readAssetIfExists(path) {
	try {
		return await readAsset(path);
	} catch {
		return null;
	}
}

export async function removeProjectAssets(projectId) {
	const fs = await getFileSystem();
	await fs.rm(`/projects/${projectId}`, { recursive: true, force: true });
}

export async function removeAllAssets() {
	const fs = await getFileSystem();

	try {
		await fs.rm('/projects', { recursive: true, force: true });
	} catch (error) {
		if (error?.message?.includes('File not found: /projects')) {
			return;
		}

		throw error;
	}
}
