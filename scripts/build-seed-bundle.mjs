#!/usr/bin/env node
// Builds the image bundle used by the provenance research seed:
//
//   static/import-samples/provenance-research-seed.zip
//   static/import-samples/provenance-research-seed.manifest.json
//
// Run with: pnpm seed:bundle
//
// Why a bundle instead of the normal upload pipeline: the seed stores bytes
// straight into OPFS, and the app only needs those bytes to be a browser- and
// jsPDF-compatible image. Downloading in Node means CORS never applies, so
// linked museum images become local files that the PDF report can embed without
// a proxy or any user interaction.
//
// Two caches keep re-runs cheap:
//   .local/seed-images/            downloaded originals (never re-fetched if present)
//   .local/seed-encoded/<profile>/ resized + AVIF-encoded output, keyed by encode profile
//
// Flags: --force (re-download), --force-encode (re-encode), --limit=N,
//        --width=N, --quality=N, --speed=N

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import encodeAvif, { init as initAvifEncode } from '@jsquash/avif/encode.js';
import decodeAvif from '@jsquash/avif/decode.js';
import decodeJpeg, { init as initJpegDecode } from '@jsquash/jpeg/decode.js';
import { decode as decodePng, init as initPngDecode } from '@jsquash/png/decode.js';
import resize, { initResize } from '@jsquash/resize/index.js';
import JSZip from 'jszip';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SOURCE_PATH = path.join(projectRoot, 'static/import-samples/provenance_research_update.json');
const BUNDLE_PATH = path.join(projectRoot, 'static/import-samples/provenance-research-seed.zip');
const MANIFEST_PATH = path.join(
	projectRoot,
	'static/import-samples/provenance-research-seed.manifest.json'
);
const MASTERS_DIR = path.join(projectRoot, '.local/seed-images');
const ENCODED_ROOT = path.join(projectRoot, '.local/seed-encoded');

// The manifest has to be readable by the seed without unzipping anything else.
const MANIFEST_ENTRY = 'images.json';
const IMAGE_DIRECTORY = 'images';
const PROCESSED_EXTENSION = 'avif';

// The report draws the object image inside a 170x170pt box, so 600px on the
// longest side is ~250 DPI at print size.
const DEFAULT_MAX_DIMENSION = 600;
const DEFAULT_QUALITY = 62;
const DEFAULT_SPEED = 9;

// Originals are requested at 2x so the local downscale keeps its detail.
const MASTER_WIDTH = 1200;
const MASTER_QUALITY = 80;

const DOWNLOAD_CONCURRENCY = 6;
const DOWNLOAD_ATTEMPTS = 3;
const RETRY_DELAY_MS = 500;
const PROGRESS_INTERVAL = 100;

const EXTENSION_BY_MIME = {
	'image/jpeg': 'jpg',
	'image/jpg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
	'image/avif': 'avif',
	'image/gif': 'gif'
};

// Encoders available in Node for re-encoding; anything else is copied verbatim.
const DECODERS = {
	jpg: (buffer) => decodeJpeg(buffer),
	jpeg: (buffer) => decodeJpeg(buffer),
	png: (buffer) => decodePng(buffer),
	avif: (buffer) => decodeAvif(buffer)
};

function readOption(name, fallback) {
	const prefix = `--${name}=`;
	const match = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
	return match ? match.slice(prefix.length) : fallback;
}

function normalizeText(value) {
	return typeof value === 'string' ? value.trim() : '';
}

function sleep(ms) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

function formatSize(bytes) {
	return `${Math.round(bytes / 1024)} KB`;
}

// Mirrors buildSourceImageKey in src/lib/dev/provenance-research-seed.js — both
// sides must agree on the key or bundled images never match an object.
function buildImageKey(record) {
	return (
		normalizeText(record?.db_id) || normalizeText(record?.object_id) || normalizeText(record?._id)
	);
}

function sanitizeFileStem(value) {
	return String(value).replace(/[^A-Za-z0-9._-]+/g, '_') || 'image';
}

function getExtension(value) {
	return (
		String(value ?? '')
			.split('.')
			.pop()
			?.toLowerCase() ?? ''
	);
}

function extensionFromUrl(value) {
	try {
		const baseName = new URL(value).pathname.split('/').pop() ?? '';
		const extension = getExtension(baseName);
		return /^[a-z0-9]+$/.test(extension) ? extension : '';
	} catch {
		return '';
	}
}

function buildMasterUrl(value) {
	const raw = normalizeText(value);

	if (!raw) {
		return '';
	}

	try {
		const url = new URL(raw);
		url.searchParams.set('auto', 'format');
		url.searchParams.set('fit', 'max');
		url.searchParams.set('q', String(MASTER_QUALITY));
		url.searchParams.set('w', String(MASTER_WIDTH));
		return url.toString();
	} catch {
		return raw;
	}
}

async function mapWithConcurrency(items, concurrency, worker) {
	const results = new Array(items.length);
	let cursor = 0;

	const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
		while (cursor < items.length) {
			const index = cursor;
			cursor += 1;
			results[index] = await worker(items[index], index);
		}
	});

	await Promise.all(runners);

	return results;
}

async function loadWasm(relativePath) {
	return fs.readFile(path.join(projectRoot, 'node_modules', relativePath));
}

// jSquash ships browser-first ESM wrappers, but every codec has a Node path as
// long as the wasm is handed over explicitly instead of being fetched.
async function initCodecs() {
	const [jpegBytes, avifBytes, pngBytes, resizeBytes] = await Promise.all([
		loadWasm('@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'),
		loadWasm('@jsquash/avif/codec/enc/avif_enc.wasm'),
		loadWasm('@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
		loadWasm('@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm')
	]);

	await Promise.all([
		initJpegDecode(new WebAssembly.Module(jpegBytes)),
		initAvifEncode(new WebAssembly.Module(avifBytes)),
		initPngDecode(new WebAssembly.Module(pngBytes)),
		initResize(resizeBytes)
	]);
}

async function downloadMaster(url) {
	let lastError;

	for (let attempt = 1; attempt <= DOWNLOAD_ATTEMPTS; attempt += 1) {
		try {
			const response = await fetch(url, { headers: { accept: 'image/*' } });

			if (!response.ok) {
				throw new Error(`HTTP ${response.status}`);
			}

			const buffer = Buffer.from(await response.arrayBuffer());
			const mime = String(response.headers.get('content-type') ?? '')
				.split(';')[0]
				.trim()
				.toLowerCase();

			return {
				buffer,
				extension: EXTENSION_BY_MIME[mime] || extensionFromUrl(url) || 'jpg'
			};
		} catch (error) {
			lastError = error;

			if (attempt < DOWNLOAD_ATTEMPTS) {
				await sleep(attempt * RETRY_DELAY_MS);
			}
		}
	}

	throw lastError ?? new Error('Download failed');
}

// Masters live in one flat folder, so any file named <stem>.<ext> is reusable
// regardless of which encode profile asked for it.
async function readMasterIndex() {
	const index = new Map();
	let entries = [];

	try {
		entries = await fs.readdir(MASTERS_DIR, { withFileTypes: true });
	} catch {
		return index;
	}

	for (const entry of entries) {
		if (!entry.isFile()) continue;

		const extension = getExtension(entry.name);
		const stem = entry.name.slice(0, -(extension.length + 1));

		if (!stem || !extension) continue;
		if (!index.has(stem)) {
			index.set(stem, { fileName: entry.name, extension });
		}
	}

	return index;
}

async function readEncodedIndex(encodedDir) {
	const index = new Set();
	let entries = [];

	try {
		entries = await fs.readdir(encodedDir);
	} catch {
		return index;
	}

	for (const fileName of entries) {
		index.add(fileName);
	}

	return index;
}

async function writeFileEnsured(filePath, data) {
	await fs.mkdir(path.dirname(filePath), { recursive: true });
	await fs.writeFile(filePath, data);
}

async function resolveMaster(target, { masterIndex, forceDownload }) {
	const cached = forceDownload ? null : masterIndex.get(target.stem);

	if (cached) {
		return {
			buffer: await fs.readFile(path.join(MASTERS_DIR, cached.fileName)),
			extension: cached.extension,
			fromCache: true
		};
	}

	const downloaded = await downloadMaster(target.masterUrl);

	await writeFileEnsured(
		path.join(MASTERS_DIR, `${target.stem}.${downloaded.extension}`),
		downloaded.buffer
	);

	return { ...downloaded, fromCache: false };
}

// Downscales to the target size and re-encodes to AVIF. Formats without a Node
// decoder are passed through untouched so the bundle still contains something
// the browser can normalize later.
async function encodeMaster(master, { maxDimension, quality, speed }) {
	const decoder = DECODERS[master.extension];

	if (!decoder) {
		return { buffer: master.buffer, extension: master.extension, reencoded: false };
	}

	const decoded = await decoder(master.buffer);
	const longestSide = Math.max(decoded.width, decoded.height);
	const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;

	// Already small enough and already AVIF — nothing to gain from a round trip.
	if (scale === 1 && master.extension === PROCESSED_EXTENSION) {
		return { buffer: master.buffer, extension: PROCESSED_EXTENSION, reencoded: false };
	}

	const targetWidth = Math.max(1, Math.round(decoded.width * scale));
	const targetHeight = Math.max(1, Math.round(decoded.height * scale));
	const resized = await resize(decoded, {
		width: targetWidth,
		height: targetHeight,
		method: 'lanczos3'
	});
	const encoded = await encodeAvif(resized, { quality, speed });

	return {
		buffer: Buffer.from(encoded),
		extension: PROCESSED_EXTENSION,
		reencoded: true
	};
}

function buildManifest(images, meta) {
	return {
		generatedAt: meta.generatedAt,
		imageCount: Object.keys(images).length,
		format: meta.format,
		maxDimension: meta.maxDimension,
		quality: meta.quality,
		speed: meta.speed,
		source: meta.source,
		images
	};
}

async function main() {
	const args = process.argv.slice(2);
	const forceDownload = args.includes('--force');
	const forceEncode = args.includes('--force-encode');
	const limit = Number.parseInt(readOption('limit', ''), 10);
	const maxDimension = Number.parseInt(readOption('width', String(DEFAULT_MAX_DIMENSION)), 10);
	const quality = Number.parseInt(readOption('quality', String(DEFAULT_QUALITY)), 10);
	const speed = Number.parseInt(readOption('speed', String(DEFAULT_SPEED)), 10);

	const encodedDir = path.join(ENCODED_ROOT, `w${maxDimension}-q${quality}-s${speed}`);

	const sourceText = await fs.readFile(SOURCE_PATH, 'utf8');
	const sourceRecords = JSON.parse(sourceText);

	if (!Array.isArray(sourceRecords)) {
		throw new Error(`${path.relative(projectRoot, SOURCE_PATH)} must contain an array of records.`);
	}

	const targets = [];
	const seenKeys = new Set();
	let skippedCount = 0;

	for (const record of sourceRecords) {
		const key = buildImageKey(record);
		const sourceUrl = normalizeText(record?.image?.url);

		if (!key || !sourceUrl) {
			skippedCount += 1;
			continue;
		}

		if (seenKeys.has(key)) {
			console.warn(`Skipping duplicate image key: ${key}`);
			skippedCount += 1;
			continue;
		}

		seenKeys.add(key);
		targets.push({
			key,
			stem: sanitizeFileStem(key),
			sourceUrl,
			masterUrl: buildMasterUrl(sourceUrl)
		});
	}

	if (Number.isFinite(limit) && limit > 0) {
		targets.length = Math.min(targets.length, limit);
	}

	if (!targets.length) {
		throw new Error('No image URLs found in the seed source file.');
	}

	console.log(
		`Building seed bundle: ${targets.length} images -> AVIF, max ${maxDimension}px, q${quality}, speed ${speed}`
	);

	const masterIndex = await readMasterIndex();
	const encodedIndex = forceEncode ? new Set() : await readEncodedIndex(encodedDir);

	console.log(
		`Cache: ${masterIndex.size} master(s) downloaded, ${encodedIndex.size} already encoded for this profile`
	);

	await initCodecs();

	const usedFileNames = new Set();
	let downloadedCount = 0;
	let reusedMasterCount = 0;
	let encodedCount = 0;
	let reusedEncodedCount = 0;
	let passthroughCount = 0;
	const failures = [];
	const bundled = [];

	for (const [index, target] of targets.entries()) {
		const fileName = `${target.stem}.${PROCESSED_EXTENSION}`;

		try {
			let buffer;
			let extension;
			let fromCache = null;

			if (encodedIndex.has(fileName)) {
				buffer = await fs.readFile(path.join(encodedDir, fileName));
				extension = PROCESSED_EXTENSION;
				reusedEncodedCount += 1;
			} else {
				const master = await resolveMaster(target, { masterIndex, forceDownload });
				fromCache = master.fromCache;

				if (fromCache) {
					reusedMasterCount += 1;
				} else {
					downloadedCount += 1;
				}

				const encoded = await encodeMaster(master, { maxDimension, quality, speed });
				buffer = encoded.buffer;
				extension = encoded.extension;

				if (encoded.reencoded) {
					encodedCount += 1;
					await writeFileEnsured(path.join(encodedDir, fileName), buffer);
				} else {
					passthroughCount += 1;
				}
			}

			let uniqueName = fileName;

			if (usedFileNames.has(uniqueName)) {
				let suffix = 1;

				while (usedFileNames.has(uniqueName)) {
					suffix += 1;
					uniqueName = `${target.stem}-${suffix}.${extension}`;
				}
			}

			usedFileNames.add(uniqueName);

			bundled.push({
				key: target.key,
				file: `${IMAGE_DIRECTORY}/${uniqueName}`,
				extension,
				source: target.sourceUrl,
				buffer
			});
		} catch (error) {
			failures.push({ key: target.key, url: target.sourceUrl, error });
			console.warn(`  ! ${target.key}: ${error?.message ?? error}`);
		}

		const processed = index + 1;
		const isLast = processed === targets.length;

		if (processed % PROGRESS_INTERVAL === 0 || isLast) {
			console.log(`  [${processed}/${targets.length}] processed`);
		}
	}

	if (!bundled.length) {
		throw new Error('No images could be prepared — nothing to bundle.');
	}

	const images = {};

	for (const entry of bundled) {
		images[entry.key] = {
			file: entry.file,
			extension: entry.extension,
			source: entry.source
		};
	}

	const manifest = buildManifest(images, {
		generatedAt: new Date().toISOString(),
		format: PROCESSED_EXTENSION,
		maxDimension,
		quality,
		speed,
		source: path.relative(projectRoot, SOURCE_PATH)
	});

	const zip = new JSZip();

	// AVIF is already compressed — storing keeps bundle creation fast.
	for (const entry of bundled) {
		zip.file(entry.file, entry.buffer, { compression: 'STORE' });
	}

	zip.file(MANIFEST_ENTRY, JSON.stringify(manifest, null, 2));

	const archive = await zip.generateAsync({
		type: 'nodebuffer',
		compression: 'DEFLATE',
		compressionOptions: { level: 1 }
	});

	const payloadBytes = bundled.reduce((total, entry) => total + entry.buffer.byteLength, 0);

	await fs.mkdir(path.dirname(BUNDLE_PATH), { recursive: true });
	await fs.writeFile(BUNDLE_PATH, archive);
	await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2));

	console.log('');
	console.log(
		`Bundle:   ${path.relative(projectRoot, BUNDLE_PATH)} (${formatSize(archive.byteLength)})`
	);
	console.log(`Manifest: ${path.relative(projectRoot, MANIFEST_PATH)}`);
	console.log(`Average:  ${formatSize(payloadBytes / bundled.length)} per image`);
	console.log(
		`Images:   ${bundled.length} bundled (${reusedEncodedCount} from encode cache, ${encodedCount} encoded, ${passthroughCount} passthrough)`
	);
	console.log(
		`Masters:  ${reusedMasterCount} reused, ${downloadedCount} downloaded, ${failures.length} failed, ${skippedCount} without an image URL`
	);

	if (failures.length) {
		console.log('Failed keys: ' + failures.map((failure) => failure.key).join(', '));
	}
}

main().catch((error) => {
	console.error(error?.stack ?? error);
	process.exitCode = 1;
});
