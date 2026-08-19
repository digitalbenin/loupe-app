// Object PDF report generation — VECTOR layout engine.
//
// Everything that is text or a border is drawn as REAL text/vector primitives
// in jsPDF with an embedded Inter TTF: metadata rows, section headers, event
// cards, footers, lines and rectangles. Only the timeline chart (axis ticks,
// bars, gradients) is rasterized from the app's own timeline DOM components,
// because it reuses the interactive timeline's exact scale/parse logic.
//
// Layout constants are taken from the Figma design at 1 design px = 1 pt.

import { mount, tick, unmount } from 'svelte';
import ProvenanceTimelineSection from '$lib/components/object-report/ProvenanceTimelineSection.svelte';
import { getEventTypeColor } from '$lib/config/event-types.js';
import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
import {
	getMediaExtension,
	getMediaUrl,
	isImageMediaEntry,
	isRemoteMedia,
	normalizeMediaEntries,
	readAssetIfExists
} from '$lib/services/assets.js';
import { sanitizeFileNameSegment } from '$lib/services/project-backup.js';

export const REPORT_BRANDING = 'Report produced using Loupe: www.loupe.com';

// --- Page geometry (A4 in pt; 1 design px == 1 pt) --------------------------
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 30;
const MARGIN_TOP = 27;
const CONTENT_WIDTH = 535;
const FOOTER_Y = PAGE_HEIGHT - 25;
const BOTTOM_LIMIT = PAGE_HEIGHT - 45;

// --- Design tokens (from src/app.scss primitives) ---------------------------
const GRAY_500 = [213, 214, 208]; // #D5D6D0 — row borders
const GRAY_600 = [203, 204, 196]; // #CBCCC4 — label column separator
const GRAY_800 = [122, 122, 118]; // #7A7A76 — metadata labels
const BLACK = [41, 41, 39]; // #292927
const CARD_BORDER = [213, 213, 213]; // #D5D5D5 — event card outline
const BODY = [27, 27, 26]; // body color
const BODY_SECONDARY = [86, 89, 92]; // rgba(29,34,38,.75) on white
const BODY_TERTIARY = [142, 144, 146]; // rgba(29,34,38,.5) on white

const FONT_FILES = {
	normal: '/fonts/Inter-Regular.ttf',
	bold: '/fonts/Inter-Bold.ttf',
	italic: '/fonts/Inter-Italic.ttf'
};

const LINE_HEIGHT_1_2 = 1.2;
const LINE_HEIGHT_1_5 = 1.5;

// --- Fonts ------------------------------------------------------------------

function toBase64(buffer) {
	const bytes = new Uint8Array(buffer);
	let binary = '';
	const chunkSize = 0x8000;
	for (let i = 0; i < bytes.length; i += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
	}
	return btoa(binary);
}

async function loadFonts(doc) {
	let loaded = false;
	for (const [style, url] of Object.entries(FONT_FILES)) {
		try {
			const response = await fetch(url);
			if (!response.ok) continue;
			const buffer = await response.arrayBuffer();
			const fileName = url.split('/').pop();
			doc.addFileToVFS(fileName, toBase64(buffer));
			doc.addFont(fileName, 'Inter', style);
			if (style === 'normal') loaded = true;
		} catch {
			// Missing font file — fall back to jsPDF's built-in Helvetica.
		}
	}
	return loaded;
}

// --- Low-level drawing helpers ----------------------------------------------

function hexToRgb(hex) {
	const normalized = String(hex ?? '').replace('#', '');
	if (normalized.length !== 6) return BLACK;
	const value = Number.parseInt(normalized, 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function setTextStyle(doc, fontsLoaded, { style = 'normal', size = 10, color = BLACK } = {}) {
	if (fontsLoaded) {
		doc.setFont('Inter', style);
	} else {
		doc.setFont('helvetica', style);
	}
	doc.setFontSize(size);
	doc.setTextColor(color[0], color[1], color[2]);
}

function setCharSpace(doc, value) {
	try {
		doc.setCharSpace(value);
	} catch {
		// CharSpace unsupported in this jsPDF build — tracking is cosmetic.
	}
}

function drawLine(doc, x1, y1, x2, y2, color = GRAY_500, width = 1) {
	doc.setDrawColor(color[0], color[1], color[2]);
	doc.setLineWidth(width);
	doc.line(x1, y1, x2, y2);
}

// Section header: black rule + uppercase 10px label (Figma).
function drawSectionHeader(doc, fontsLoaded, x, y, label) {
	drawLine(doc, x, y, x + CONTENT_WIDTH, y, BLACK);
	setCharSpace(doc, 0.2);
	setTextStyle(doc, fontsLoaded, { size: 10, color: BLACK });
	doc.text(label, x, y + 10, { baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_2 });
	setCharSpace(doc, 0);
	return y + 10 + 12;
}

function drawFooter(doc, fontsLoaded) {
	setTextStyle(doc, fontsLoaded, { size: 8, color: BLACK });
	doc.text(
		`${REPORT_BRANDING} · ${new Date().toISOString().slice(0, 10)}`,
		MARGIN_X,
		FOOTER_Y,
		{ baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_2 }
	);
}

// Metadata table: rows with a #D5D6D0 top rule, 126px label column, wrapped
// value. Returns the next y cursor. Mirrors Figma's "Object info" rows.
function drawMetadataRows(
	doc,
	fontsLoaded,
	x,
	y,
	rows,
	{ width = CONTENT_WIDTH, labelWidth = 126, gap = 10, rowMinHeight = 25 } = {}
) {
	const valueWidth = width - labelWidth - gap;
	for (const row of rows) {
		// Measure with the exact font that will render the value so wrapping
		// matches the drawn text (jsPDF measures with the active font).
		setTextStyle(doc, fontsLoaded, { size: 10, color: row.valueColor ?? BODY });
		const lines = doc.splitTextToSize(String(row.value ?? '') || ' ', valueWidth);
		const lineCount = Math.max(1, lines.length);
		const rowHeight = Math.max(rowMinHeight, 6 + lineCount * Math.round(10 * LINE_HEIGHT_1_5) + 6);

		drawLine(doc, x, y, x + width, y);
		setTextStyle(doc, fontsLoaded, { size: 10, color: GRAY_800 });
		doc.text(String(row.label ?? ''), x, y + 6, { baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_2 });
		setTextStyle(doc, fontsLoaded, { size: 10, color: row.valueColor ?? BODY });
		doc.text(lines, x + labelWidth + gap, y + 6, { baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_5 });

		y += rowHeight;
	}
	return y;
}

// --- Object info (page 1) ----------------------------------------------------

function buildInfoRows(record, ownerName) {
	const rows = [
		{ key: 'title', label: 'Object title', value: String(record?.title ?? '').trim() },
		{ key: 'inventory', label: 'Inventory number', value: String(record?.inventoryNumber ?? '').trim() },
		{ key: 'owner', label: 'Current owner', value: ownerName || '—' },
		{ key: 'link', label: 'Link', value: String(record?.link ?? '').trim() }
	].filter((row) => row.value || row.key === 'owner');

	const metadata = record?.metadata;
	if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
		for (const [key, value] of Object.entries(metadata)) {
			const label = String(key).trim();
			const text =
				typeof value === 'string'
					? value.trim()
					: value == null
						? ''
						: Array.isArray(value)
							? value.join(', ')
							: typeof value === 'object'
								? JSON.stringify(value)
								: String(value);
			if (label && text) {
				rows.push({ key: `metadata:${key}`, label, value: text });
			}
		}
	}

	return rows;
}

// Loads an image data URL into an <img> to read its natural dimensions.
function getImageDimensions(dataUrl) {
	return new Promise((resolve) => {
		const img = new Image();
		img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
		img.onerror = () => resolve(null);
		img.src = dataUrl;
	});
}

async function drawObjectInfoPage(doc, fontsLoaded, record, ownerName, imageDataUrl) {
	let y = MARGIN_TOP;
	y = drawSectionHeader(doc, fontsLoaded, MARGIN_X, y, 'OBJECT INFO');
	y += 16;

	const tableWidth = 353; // 126 label + 10 gap + 217 value, per Figma
	const imageX = MARGIN_X + tableWidth + 12;
	const rows = buildInfoRows(record, ownerName);

	if (imageDataUrl) {
		// Derive the format from the actual data URL MIME type — jsPDF only
		// supports PNG/JPEG (WebP in some builds), so anything else must have
		// been normalized to JPEG by resolveFirstImageDataUrl.
		const mime = String(imageDataUrl).split(';')[0].split(':')[1] ?? '';
		const format = mime === 'image/png' ? 'PNG' : 'JPEG';
		try {
			// Fit the image into the 170×170 box preserving aspect ratio
			// (contain), centered in the box.
			let drawW = 170;
			let drawH = 170;
			const dims = await getImageDimensions(imageDataUrl);
			if (dims?.width && dims?.height) {
				const scale = Math.min(170 / dims.width, 170 / dims.height);
				drawW = dims.width * scale;
				drawH = dims.height * scale;
			}
			const offsetX = imageX + (170 - drawW) / 2;
			const offsetY = y + (170 - drawH) / 2;
			doc.addImage(imageDataUrl, format, offsetX, offsetY, drawW, drawH, undefined, 'FAST');
		} catch {
			// Unreadable image — fall through to placeholder box.
		}
	} else {
		// No embeddable image (remote/CORS-blocked, or none) — draw the empty
		// 170×170 placeholder box from the Figma design.
		doc.setDrawColor(GRAY_500[0], GRAY_500[1], GRAY_500[2]);
		doc.setLineWidth(1);
		doc.setFillColor(245, 245, 243); // $gray-200
		doc.roundedRect(imageX, y, 170, 170, 4, 4, 'FD');
	}

	drawMetadataRows(doc, fontsLoaded, MARGIN_X, y, rows, { width: tableWidth });
	drawFooter(doc, fontsLoaded);
}

// --- Event cards (vector) ----------------------------------------------------

function buildEventCardRows(event) {
	const actorsToText = (actors) =>
		Array.isArray(actors) ? actors.map((actor) => actor?.name ?? '').filter(Boolean).join(', ') : '';

	const rows = [
		{
			key: 'type',
			label: 'Event type',
			value: event?.eventType ?? 'Unknown',
			valueColor: hexToRgb(getEventTypeColor(event?.eventType))
		},
		{ key: 'date', label: 'Date', value: getEventDatePhrase(event?.eventDateEdtf) },
		{ key: 'edtf', label: 'Dated EDTF', value: String(event?.eventDateEdtf ?? ''), valueColor: BODY_TERTIARY },
		{ key: 'locationStart', label: 'Location (start)', value: String(event?.eventLocationStart ?? '') },
		{ key: 'locationEnd', label: 'Location (end)', value: String(event?.eventLocationEnd ?? '') },
		{ key: 'description', label: 'Description', value: String(event?.eventDescription ?? '') },
		{ key: 'sourceActors', label: 'Actors (Source)', value: actorsToText(event?.sourceActors) },
		{ key: 'targetActors', label: 'Actors (Target)', value: actorsToText(event?.targetActors) },
		{ key: 'notes', label: 'Notes', value: String(event?.eventNotes ?? '') },
		{
			key: 'references',
			label: 'References',
			value: Array.isArray(event?.references)
				? event.references.map((ref) => ref?.title ?? '').filter(Boolean).join(', ')
				: ''
		}
	];

	return rows.filter((row) => String(row.value ?? '').trim() || row.key === 'type');
}

// Pure measurement — returns lines and per-row heights so drawing matches
// exactly and cards can be packed across pages without splitting.
// IMPORTANT: jsPDF measures text with the ACTIVE font, so we set the exact
// font/size used for drawing before every splitTextToSize call, otherwise
// wrapped lines are measured too narrow and overflow the right edge.
function computeEventCardLayout(doc, fontsLoaded, event, width) {
	const innerX = 10;
	const innerWidth = width - innerX * 2;

	const title = String(event?.eventTitle ?? '').trim() || event?.eventType || 'Event';
	setTextStyle(doc, fontsLoaded, { size: 12, color: BLACK });
	const titleLines = doc.splitTextToSize(title, innerWidth);
	const titleHeight = Math.max(1, titleLines.length) * Math.round(12 * LINE_HEIGHT_1_2);

	const rowLayouts = buildEventCardRows(event).map((row) => {
		setTextStyle(doc, fontsLoaded, { size: 10, color: row.valueColor ?? BODY });
		const lines = doc.splitTextToSize(String(row.value ?? '') || ' ', innerWidth - 126 - 10);
		const rowHeight = Math.max(25, 6 + Math.max(1, lines.length) * Math.round(10 * LINE_HEIGHT_1_5) + 6);
		return { ...row, lines, rowHeight };
	});

	const rowsHeight = rowLayouts.reduce((sum, row) => sum + row.rowHeight, 0);
	const height = innerX * 2 + titleHeight + 8 + rowsHeight;

	return { height, titleLines, titleHeight, rowLayouts };
}

function drawEventCard(doc, fontsLoaded, x, y, event, width = CONTENT_WIDTH) {
	const layout = computeEventCardLayout(doc, fontsLoaded, event, width);

	doc.setDrawColor(CARD_BORDER[0], CARD_BORDER[1], CARD_BORDER[2]);
	doc.setLineWidth(1);
	doc.rect(x, y, width, layout.height);

	let cursor = y + 10;
	setTextStyle(doc, fontsLoaded, { size: 12, color: BLACK });
	doc.text(layout.titleLines, x + 10, cursor, { baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_2 });
	cursor += layout.titleHeight + 8;

	for (const row of layout.rowLayouts) {
		drawLine(doc, x + 10, cursor, x + width - 10, cursor);
		setTextStyle(doc, fontsLoaded, { size: 10, color: GRAY_800 });
		doc.text(row.label, x + 20, cursor + 6, { baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_2 });
		setTextStyle(doc, fontsLoaded, { size: 10, color: row.valueColor ?? BODY });
		doc.text(row.lines, x + 20 + 126 + 10, cursor + 6, { baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_5 });
		cursor += row.rowHeight;
	}

	return y + layout.height;
}

// --- Timeline (rasterized chart only) -----------------------------------------

async function captureTimelineRaster(linkedEvents) {
	const { default: html2canvas } = await import('html2canvas-pro');

	const container = document.createElement('div');
	container.style.cssText =
		'position: fixed; left: -9999px; top: 0; width: 595px; padding: 30px; background: #fff;';
	document.body.appendChild(container);

	const app = mount(ProvenanceTimelineSection, {
		target: container,
		props: { linkedEvents, showHeader: false }
	});

	try {
		await document.fonts.ready;
		await tick();
		await new Promise((resolve) => requestAnimationFrame(resolve));

		const el = container.firstElementChild;
		const canvas = await html2canvas(el, {
			scale: 2,
			backgroundColor: '#ffffff',
			logging: false,
			width: el.offsetWidth,
			height: el.offsetHeight,
			windowWidth: el.offsetWidth
		});

		return {
			dataUrl: canvas.toDataURL('image/png'),
			width: canvas.width / 2,
			height: canvas.height / 2
		};
	} finally {
		unmount(app);
		container.remove();
	}
}

// --- Page flow ---------------------------------------------------------------

export function buildObjectReportFileName(record) {
	const base = sanitizeFileNameSegment(record?.inventoryNumber || record?.title || 'object');
	return `${base}-object-report.pdf`;
}

// Chronological order for the report: events are stored with a user-defined
// sort order (for card reordering in the UI), but the PDF timeline and event
// cards must read chronologically. Falls back to the stored sortOrder to keep
// a stable order for events without resolvable dates.
export function sortLinkedEventsChronologically(events) {
	const sorted = Array.isArray(events) ? [...events] : [];

	sorted.sort((left, right) => {
		const leftStart = String(left?.eventDateFilterStart ?? '').trim();
		const rightStart = String(right?.eventDateFilterStart ?? '').trim();
		const leftEnd = String(left?.eventDateFilterEnd ?? '').trim();
		const rightEnd = String(right?.eventDateFilterEnd ?? '').trim();

		if (leftStart && rightStart && leftStart !== rightStart) {
			return leftStart.localeCompare(rightStart);
		}
		if (leftEnd && rightEnd && leftEnd !== rightEnd) {
			return leftEnd.localeCompare(rightEnd);
		}

		const leftOrder = Number.isFinite(Number(left?.sortOrder)) ? Number(left.sortOrder) : Number.MAX_SAFE_INTEGER;
		const rightOrder = Number.isFinite(Number(right?.sortOrder)) ? Number(right.sortOrder) : Number.MAX_SAFE_INTEGER;
		return leftOrder - rightOrder;
	});

	return sorted;
}

function resolveOwnerName(record, selectOptions) {
	const owner = (selectOptions?.actors ?? []).find((option) => option?.value === record?.ownerId);
	return owner?.label ?? '';
}

function imageMime(extension) {
	const ext = String(extension ?? '').toLowerCase();
	if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
	if (ext === 'png') return 'image/png';
	if (ext === 'webp') return 'image/webp';
	if (ext === 'gif') return 'image/gif';
	if (ext === 'avif') return 'image/avif';
	return 'application/octet-stream';
}

function blobToDataUrl(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result);
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}

// jsPDF can only embed PNG/JPEG (and WebP in some builds) — there is no AVIF
// decoder. The app stores every uploaded image as AVIF (see
// processAndStoreImages), so without re-encoding, addImage would silently
// produce a 0×0 image and the report would show the placeholder box instead
// of the photo. Re-encode anything that isn't PNG/JPEG to JPEG.
async function normalizeImageBlobForPdf(blob) {
	const mime = String(blob?.type ?? '');
	if (mime === 'image/png' || mime === 'image/jpeg') return blob;

	try {
		const bitmap = await createImageBitmap(blob);
		const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
		const ctx = canvas.getContext('2d');
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, bitmap.width, bitmap.height);
		ctx.drawImage(bitmap, 0, 0);
		bitmap.close();
		return await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
	} catch {
		// Unreadable/unsupported — let the caller fall back to the placeholder.
		return blob;
	}
}

async function resolveFirstImageDataUrl(record) {
	const entries = normalizeMediaEntries(record?.media ?? []);
	const imageEntry = entries.find((entry) => isImageMediaEntry(entry));
	if (!imageEntry) return null;

	const url = getMediaUrl(imageEntry);
	if (!url) return null;

	try {
		let blob;
		if (isRemoteMedia(imageEntry)) {
			const response = await fetch(url, { mode: 'cors' });
			if (!response.ok) return null;
			blob = await response.blob();
		} else {
			const buffer = await readAssetIfExists(url);
			if (!buffer) return null;
			blob = new Blob([buffer], { type: imageMime(getMediaExtension(url)) });
		}
		return await blobToDataUrl(await normalizeImageBlobForPdf(blob));
	} catch {
		return null;
	}
}

export async function renderObjectReportPdf({ record, ownerName, imageDataUrl, linkedEvents }) {
	const { jsPDF } = await import('jspdf');
	const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
	const fontsLoaded = await loadFonts(doc);

	// Page 1 — object metadata (mandatory break after).
	await drawObjectInfoPage(doc, fontsLoaded, record, ownerName, imageDataUrl);

	if (linkedEvents.length > 0) {
		// Page 2 — timeline chart + as many event cards as fit.
		const timeline = await captureTimelineRaster(linkedEvents);

		doc.addPage();
		let y = MARGIN_TOP;
		y = drawSectionHeader(doc, fontsLoaded, MARGIN_X, y, 'PROVENANCE TIMELINE');
		y += 14;
		doc.addImage(timeline.dataUrl, 'PNG', MARGIN_X, y, timeline.width, timeline.height);
		y += timeline.height + 16;
		drawFooter(doc, fontsLoaded);

		// Event cards — vector, never split across pages, repeated section
		// header only when a new page starts a new batch.
		let eventsHeaderDrawn = false;
		for (const event of linkedEvents) {
			const layout = computeEventCardLayout(doc, fontsLoaded, event, CONTENT_WIDTH);
			if (y + layout.height > BOTTOM_LIMIT) {
				doc.addPage();
				y = MARGIN_TOP;
				eventsHeaderDrawn = false;
				drawFooter(doc, fontsLoaded);
			}

			if (!eventsHeaderDrawn) {
				y = drawSectionHeader(doc, fontsLoaded, MARGIN_X, y, 'PROVENANCE EVENT DETAILS');
				y += 16;
				eventsHeaderDrawn = true;
			}

			drawEventCard(doc, fontsLoaded, MARGIN_X, y, event, CONTENT_WIDTH);
			y += layout.height + 16;
		}
	}

	return doc;
}

export async function downloadObjectReport({ record, linkedEvents, selectOptions }) {
	const ownerName = resolveOwnerName(record, selectOptions);
	const imageDataUrl = await resolveFirstImageDataUrl(record);
	const doc = await renderObjectReportPdf({
		record,
		ownerName,
		imageDataUrl,
		linkedEvents: sortLinkedEventsChronologically(linkedEvents)
	});
	doc.save(buildObjectReportFileName(record));
}
