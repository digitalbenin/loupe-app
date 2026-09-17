import encodeAvif from '@jsquash/avif/encode';
import decodeJpeg from '@jsquash/jpeg/decode';
import { decode as decodePng } from '@jsquash/png';
import resize from '@jsquash/resize';
import { createWorker } from 'opfs-worker';

let fileSystemPromise;

export function isRecord(value) {
	return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function isRemoteUrl(value) {
	return /^https?:\/\//i.test(String(value ?? ''));
}

function isMissingPathError(error, path) {
	const message = String(error?.message ?? '');
	const normalizedPath = String(path ?? '');

	return (
		error?.name === 'NotFoundError' ||
		message.includes(`File not found: ${normalizedPath}`) ||
		message.includes('A requested file or directory could not be found') ||
		message.includes('The requested file or directory could not be found')
	);
}

function getFileSystem() {
	if (!fileSystemPromise) {
		fileSystemPromise = createWorker({ root: '/db-provenance-tool' });
	}

	return fileSystemPromise;
}

export function getBaseName(name) {
	return (
		String(name ?? '')
			.split(/[\\/]/)
			.pop() ?? ''
	);
}

function getMediaPathname(value) {
	const mediaUrl = getMediaUrl(value).trim();

	if (!mediaUrl) {
		return '';
	}

	try {
		return new URL(mediaUrl, 'https://db-provenance-tool.local').pathname;
	} catch {
		return mediaUrl.split(/[?#]/, 1)[0] ?? '';
	}
}

export function getMediaUrl(value) {
	if (typeof value === 'string') {
		return value;
	}

	if (isRecord(value) && typeof value.url === 'string') {
		return value.url;
	}

	return '';
}

export function getMediaExtension(value) {
	const pathname = getMediaPathname(value);
	const baseName = getBaseName(pathname);
	return baseName.split('.').pop()?.toLowerCase() ?? '';
}

export function isImageMediaEntry(value) {
	return ['avif', 'png', 'jpg', 'jpeg', 'gif', 'webp'].includes(getMediaExtension(value));
}

export function isPdfMediaEntry(value) {
	return getMediaExtension(value) === 'pdf';
}

export function isRemoteMedia(value) {
	const mediaUrl = getMediaUrl(value);

	if (!mediaUrl) {
		return false;
	}

	if (isRecord(value) && 'remote' in value) {
		return value.remote === true;
	}

	return isRemoteUrl(mediaUrl);
}

export function normalizeMediaEntry(value) {
	const mediaUrl = getMediaUrl(value).trim();

	if (!mediaUrl) {
		return null;
	}

	const normalizedEntry = isRecord(value) ? { ...value, url: mediaUrl } : { url: mediaUrl };
	normalizedEntry.remote = isRemoteMedia(value);

	return normalizedEntry;
}

export function normalizeMediaEntries(values) {
	if (!Array.isArray(values)) {
		return [];
	}

	return values.map((value) => normalizeMediaEntry(value)).filter(Boolean);
}

export function createLocalMediaEntries(paths) {
	return normalizeMediaEntries(
		(paths ?? []).map((path) => ({
			url: path,
			remote: false
		}))
	);
}

export function mergeMediaEntries(...groups) {
	const merged = [];
	const seen = new Set();

	for (const group of groups) {
		for (const entry of normalizeMediaEntries(group)) {
			const key = `${entry.remote ? 'remote' : 'local'}:${entry.url}`;

			if (seen.has(key)) {
				continue;
			}

			seen.add(key);
			merged.push(entry);
		}
	}

	return merged;
}

// URL an asset was downloaded/imported from, when the local copy is not the
// original. Lets exports fall back to something durable without storing the
// remote location as a second, visually duplicate media entry.
export function getMediaSourceUrl(value) {
	if (!isRecord(value)) {
		return '';
	}

	return getMediaUrl(value.sourceUrl).trim();
}

// Media entries that can stand on their own in a backup: remote URLs, plus local
// assets that remember where they came from. Backups carry no asset bytes (see
// includesAssets in api/backup.js), so a bare local path would be a dead link
// after a restore.
export function getExportableMediaEntries(values) {
	return normalizeMediaEntries(values)
		.map((entry) => {
			if (entry.remote === true) {
				return entry;
			}

			const sourceUrl = getMediaSourceUrl(entry);

			return sourceUrl ? { url: sourceUrl, remote: true } : null;
		})
		.filter(Boolean);
}

function encodeOriginalFileName(name) {
	return encodeURIComponent(getBaseName(name)).replace(/%20/g, '+');
}

function decodeOriginalFileName(name) {
	try {
		return decodeURIComponent(String(name ?? '').replace(/\+/g, '%20'));
	} catch {
		return String(name ?? '');
	}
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

	if (file.type === 'image/webp') {
		const blob = new Blob([buffer], { type: 'image/webp' });
		const bitmap = await createImageBitmap(blob);
		const { width, height } = bitmap;
		const canvas = new OffscreenCanvas(width, height);
		const ctx = canvas.getContext('2d');
		ctx.drawImage(bitmap, 0, 0);
		bitmap.close();
		return ctx.getImageData(0, 0, width, height);
	}

	throw new Error(`Unsupported image type: ${file.type}`);
}

// Exported so callers that store raw bytes (the sample seed bundle) can plan
// media entries before writing, and still land on the same path convention
// that getThumbnailAssetPath/getAssetDisplayName parse.
export function buildMediaAssetPath({
	projectId,
	entity,
	recordId,
	index,
	extension,
	originalName
}) {
	const encodedOriginalName = encodeOriginalFileName(originalName);
	return `/projects/${projectId}/${entity}/${recordId}/asset-${index + 1}__${encodedOriginalName}.${extension}`;
}

function buildThumbnailPath({ projectId, entity, recordId, index }) {
	return `/projects/${projectId}/${entity}/${recordId}/thumb-${index + 1}.avif`;
}

function getStoredFileKind(file) {
	if (file.type.startsWith('image/')) {
		return 'image';
	}

	if (file.type.startsWith('video/')) {
		return 'video';
	}

	if (file.type.startsWith('audio/')) {
		return 'audio';
	}

	if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
		return 'pdf';
	}

	return 'file';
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
	if (isRemoteMedia(path)) {
		return null;
	}

	const mediaUrl = getMediaUrl(path);
	const match = String(mediaUrl ?? '').match(
		/^(.*\/)(asset-(\d+))(?:__[^/]+)?\.(avif|png|jpe?g|gif|webp)$/i
	);

	if (!match) {
		return null;
	}

	return `${match[1]}thumb-${match[3]}.avif`;
}

export function getAssetDisplayName(value) {
	const mediaUrl = getMediaUrl(value);

	if (!mediaUrl) {
		return '';
	}

	if (isRecord(value) && typeof value.name === 'string' && value.name.trim()) {
		return value.name;
	}

	const baseName = getBaseName(getMediaPathname(value));
	const match = baseName.match(/^asset-\d+__(.+)\.[^.]+$/i);

	if (!match) {
		return baseName;
	}

	return decodeOriginalFileName(match[1]);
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
		const kind = getStoredFileKind(file);

		if (kind === 'video' || kind === 'audio' || kind === 'pdf' || kind === 'file') {
			const extension =
				file.name.split('.').pop() || (kind === 'video' ? 'mp4' : kind === 'audio' ? 'mp3' : 'bin');
			const buffer = await file.arrayBuffer();
			const assetPath = buildMediaAssetPath({
				projectId,
				entity,
				recordId,
				index: assetIndex,
				extension,
				originalName: file.name
			});
			await fs.writeFile(assetPath, new Uint8Array(buffer));
			storedPaths.push(assetPath);
			onFileStored?.({
				file,
				assetPath,
				assetIndex,
				kind
			});
			await new Promise((r) => requestAnimationFrame(r));
		} else {
			const imageData = await decodeImage(file);
			const longestSide = Math.max(imageData.width, imageData.height);
			const scale = longestSide > 1800 ? 1800 / longestSide : 1;
			const nextWidth = Math.max(1, Math.round(imageData.width * scale));
			const nextHeight = Math.max(1, Math.round(imageData.height * scale));
			const resized = await resize(imageData, { width: nextWidth, height: nextHeight });
			const avifBuffer = await encodeAvif(resized, {
				quality: 60,
				effort: 1
			});
			const thumbnailSource = createThumbnailSource(imageData);
			const thumbnailData = await resize(thumbnailSource, {
				width: 150,
				height: 150
			});
			const thumbnailBuffer = await encodeAvif(thumbnailData, {
				quality: 55,
				effort: 1
			});
			const assetPath = buildMediaAssetPath({
				projectId,
				entity,
				recordId,
				index: assetIndex,
				extension: 'avif',
				originalName: file.name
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
			await new Promise((r) => requestAnimationFrame(r));
		}
	}

	return createLocalMediaEntries(storedPaths);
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

// Writes raw bytes at an already-computed asset path, creating parent folders.
// Used by import paths that bring their own encoded bytes (the sample seed
// bundle) instead of going through processAndStoreImages.
export async function writeAssetBytes(assetPath, data) {
	const fs = await getFileSystem();
	const separatorIndex = assetPath.lastIndexOf('/');

	if (separatorIndex > 0) {
		await fs.mkdir(assetPath.slice(0, separatorIndex), { recursive: true });
	}

	await fs.writeFile(assetPath, data instanceof Uint8Array ? data : new Uint8Array(data));

	return assetPath;
}

export async function removeProjectAssets(projectId) {
	const fs = await getFileSystem();
	const projectPath = `/projects/${projectId}`;

	try {
		await fs.rm(projectPath, { recursive: true, force: true });
	} catch (error) {
		if (isMissingPathError(error, projectPath)) {
			return;
		}

		throw error;
	}
}

export async function ensureProjectAssetsRoot(projectId) {
	const fs = await getFileSystem();
	await fs.mkdir(`/projects/${projectId}`, { recursive: true });
}

export async function getProjectMediaSize(projectId) {
	const fs = await getFileSystem();
	const entries = await fs.index();
	let totalSize = 0;
	for (const [path, stat] of entries) {
		if (path.startsWith(`/projects/${projectId}/`) && stat.isFile) {
			totalSize += stat.size;
		}
	}
	return totalSize;
}

export async function removeAllAssets() {
	const fs = await getFileSystem();
	const projectsPath = '/projects';

	try {
		await fs.rm(projectsPath, { recursive: true, force: true });
	} catch (error) {
		if (isMissingPathError(error, projectsPath)) {
			return;
		}

		throw error;
	}
}
