// Object PDF report generation — VECTOR layout engine.
//
// Everything is drawn as REAL text/vector primitives in jsPDF with an embedded
// Inter TTF: metadata rows, section headers, event cards, lines and
// rectangles. The provenance timeline is vector too — its text is selectable
// and the bars stay crisp at any zoom. The geometry for it lives in
// report-timeline.js and shares the app timeline's date → x scale (see
// computeTimelineScale in components/timeline/timelineUtils.js), so the PDF
// matches the chart rendered on screen.
//
// Layout constants are taken from the Figma design at 1 design px = 1 pt.

import {
	LINE_HEIGHT_FACTOR,
	TIMELINE,
	TIMELINE_COLORS,
	TIMELINE_WIDTH,
	buildBarLaneClip,
	buildTimelineAxis,
	buildTimelineRows,
	computeReportTimelineScale,
	labelBlockTop
} from '$lib/services/report-timeline.js';
import { getEventTypeColor } from '$lib/config/event-types.js';
import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
import {
	getMediaExtension,
	getMediaSourceUrl,
	getMediaUrl,
	isImageMediaEntry,
	isRemoteMedia,
	normalizeMediaEntries,
	readAssetIfExists
} from '$lib/services/assets.js';
import { sanitizeFileNameSegment } from '$lib/utils/file-name.js';

// --- Page geometry (A4 in pt; 1 design px == 1 pt) --------------------------
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 30;
const MARGIN_TOP = 27;
const CONTENT_WIDTH = 535;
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
	const padding = 6;
	const lineHeight = Math.round(10 * LINE_HEIGHT_1_5);
	const getRowHeight = (count) => Math.max(rowMinHeight, 2 * padding + count * lineHeight);
	const fullPageRoom = BOTTOM_LIMIT - y;

	for (const row of rows) {
		setTextStyle(doc, fontsLoaded, { size: 10, color: row.valueColor ?? BODY });
		const lines = doc.splitTextToSize(String(row.value ?? '') || ' ', valueWidth);
		const rowHeight = getRowHeight(lines.length);

		for (let offset = 0; offset < lines.length; ) {
			const room = BOTTOM_LIMIT - y;
			// Keep rows together when they fit on a fresh page. Split longer
			// values at wrapped line boundaries and repeat their label.
			if (
				room < getRowHeight(1) ||
				(offset === 0 && rowHeight > room && rowHeight <= fullPageRoom)
			) {
				doc.addPage();
				y = drawSectionHeader(doc, fontsLoaded, x, MARGIN_TOP, 'OBJECT INFO (CONTINUED)') + 16;
			}

			const availableLines = Math.floor((BOTTOM_LIMIT - y - 2 * padding) / lineHeight);
			const pageLines = lines.slice(offset, offset + availableLines);

			drawLine(doc, x, y, x + width, y);
			setTextStyle(doc, fontsLoaded, { size: 10, color: GRAY_800 });
			doc.text(String(row.label ?? ''), x, y + padding, {
				baseline: 'top',
				lineHeightFactor: LINE_HEIGHT_1_2
			});
			setTextStyle(doc, fontsLoaded, { size: 10, color: row.valueColor ?? BODY });
			doc.text(pageLines, x + labelWidth + gap, y + padding, {
				baseline: 'top',
				lineHeightFactor: LINE_HEIGHT_1_5
			});

			y += getRowHeight(pageLines.length);
			offset += pageLines.length;
		}
	}
	return y;
}

// --- Object info ----------------------------------------------------

function buildInfoRows(record, ownerName) {
	const rows = [
		{ key: 'title', label: 'Object title', value: String(record?.title ?? '').trim() },
		{
			key: 'inventory',
			label: 'Inventory number',
			value: String(record?.inventoryNumber ?? '').trim()
		},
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

function drawObjectInfoPage(doc, fontsLoaded, record, ownerName, image) {
	let y = MARGIN_TOP;
	y = drawSectionHeader(doc, fontsLoaded, MARGIN_X, y, 'OBJECT INFO');
	y += 16;

	const tableWidth = 353; // 126 label + 10 gap + 217 value, per Figma
	const imageX = MARGIN_X + tableWidth + 12;
	const rows = buildInfoRows(record, ownerName);

	let hasImage = false;
	if (image) {
		const { data, format, alias, width = 170, height = 170 } = image;
		const scale = 170 / Math.max(width, height);
		const drawW = width * scale;
		const drawH = height * scale;
		const offsetX = imageX + (170 - drawW) / 2;
		const offsetY = y + (170 - drawH) / 2;

		try {
			doc.addImage(data, format, offsetX, offsetY, drawW, drawH, alias, 'FAST');
			hasImage = true;
		} catch {
			// Unreadable image.
		}
	}
	if (!hasImage) {
		doc.setDrawColor(GRAY_500[0], GRAY_500[1], GRAY_500[2]);
		doc.setLineWidth(1);
		doc.setFillColor(245, 245, 243); // $gray-200
		doc.roundedRect(imageX, y, 170, 170, 4, 4, 'FD');
	}

	drawMetadataRows(doc, fontsLoaded, MARGIN_X, y, rows, { width: tableWidth });
}

// --- Event cards (vector) ----------------------------------------------------

function buildEventCardRows(event) {
	const actorsToText = (actors) =>
		Array.isArray(actors)
			? actors
					.map((actor) => actor?.name ?? '')
					.filter(Boolean)
					.join(', ')
			: '';

	const rows = [
		{
			key: 'type',
			label: 'Event type',
			value: event?.eventType ?? 'Unknown',
			valueColor: hexToRgb(getEventTypeColor(event?.eventType))
		},
		{ key: 'date', label: 'Date', value: getEventDatePhrase(event?.eventDateEdtf) },
		{
			key: 'edtf',
			label: 'Dated EDTF',
			value: String(event?.eventDateEdtf ?? ''),
			valueColor: BODY_TERTIARY
		},
		{
			key: 'locationStart',
			label: 'Location (start)',
			value: String(event?.eventLocationStart ?? '')
		},
		{ key: 'locationEnd', label: 'Location (end)', value: String(event?.eventLocationEnd ?? '') },
		{ key: 'description', label: 'Description', value: String(event?.eventDescription ?? '') },
		{ key: 'sourceActors', label: 'Actors (Source)', value: actorsToText(event?.sourceActors) },
		{ key: 'targetActors', label: 'Actors (Target)', value: actorsToText(event?.targetActors) },
		{ key: 'notes', label: 'Notes', value: String(event?.eventNotes ?? '') },
		{
			key: 'references',
			label: 'References',
			value: Array.isArray(event?.references)
				? event.references
						.map((ref) => ref?.title ?? '')
						.filter(Boolean)
						.join(', ')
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
		const rowHeight = Math.max(
			25,
			6 + Math.max(1, lines.length) * Math.round(10 * LINE_HEIGHT_1_5) + 6
		);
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
	doc.text(layout.titleLines, x + 10, cursor, {
		baseline: 'top',
		lineHeightFactor: LINE_HEIGHT_1_2
	});
	cursor += layout.titleHeight + 8;

	for (const row of layout.rowLayouts) {
		drawLine(doc, x + 10, cursor, x + width - 10, cursor);
		setTextStyle(doc, fontsLoaded, { size: 10, color: GRAY_800 });
		doc.text(row.label, x + 20, cursor + 6, { baseline: 'top', lineHeightFactor: LINE_HEIGHT_1_2 });
		setTextStyle(doc, fontsLoaded, { size: 10, color: row.valueColor ?? BODY });
		doc.text(row.lines, x + 20 + 126 + 10, cursor + 6, {
			baseline: 'top',
			lineHeightFactor: LINE_HEIGHT_1_5
		});
		cursor += row.rowHeight;
	}

	return y + layout.height;
}

// --- Timeline (vector) -------------------------------------------------------

// Wraps text with the exact font that will render it — jsPDF measures with the
// active font, so the font must be set before every splitTextToSize call.
function makeTextWrapper(doc, fontsLoaded) {
	return (text, size, maxWidth, charSpace = 0) => {
		setTextStyle(doc, fontsLoaded, { size, color: BODY });
		if (charSpace) setCharSpace(doc, charSpace);

		const lines = doc.splitTextToSize(String(text ?? '') || ' ', maxWidth);

		if (charSpace) setCharSpace(doc, 0);
		return Array.isArray(lines) ? lines : [String(lines)];
	};
}

const offsetPoint = ([x, y], dx, dy) => [x + dx, y + dy];

function offsetClip(clip, dx, dy) {
	if (!clip) return null;
	if (clip.kind === 'polygon') {
		return { ...clip, points: clip.points.map((point) => offsetPoint(point, dx, dy)) };
	}
	return { ...clip, x: clip.x + dx, y: clip.y + dy };
}

// Moves a shape descriptor from bar-area coordinates into page coordinates.
function offsetShape(shape, dx, dy) {
	const next = { ...shape };
	if (next.clip) next.clip = offsetClip(next.clip, dx, dy);

	if (next.kind === 'polygon') {
		next.points = next.points.map((point) => offsetPoint(point, dx, dy));
	} else if (next.kind === 'circle') {
		next.cx += dx;
		next.cy += dy;
	} else {
		next.x += dx;
		next.y += dy;
	}

	return next;
}

// Adds a path to the current path without painting it, so it can be used as a
// clip region (PDF `W n`).
function clipToPath(doc, clip) {
	if (clip.kind === 'polygon') {
		const [[firstX, firstY], ...rest] = clip.points;
		doc.moveTo(firstX, firstY);
		for (const [x, y] of rest) doc.lineTo(x, y);
		doc.close();
	} else {
		doc.rect(clip.x, clip.y, clip.w, clip.h, null);
	}

	doc.clip();
	doc.discardPath();
}

// Unknown interval ends fade out towards their open side. Painted as a single
// axial shading so the ramp is continuous, rather than a stack of solid bands.
//
// The page is white, so fading to white is visually identical to fading to
// transparent and needs no soft mask. Shading patterns only exist in jsPDF's
// "advanced" API mode, which is also why the path is built inside the same
// block: advanced mode uses the top-left coordinate space this file uses
// everywhere else.
function drawGradientShape(doc, shape) {
	const centerY = shape.y + shape.h / 2;

	// Pattern keys must be unique and are cached by jsPDF, so deriving the key
	// from the geometry and colours dedupes identical fades across rows/pages.
	const key = [
		'timeline-fade',
		shape.x.toFixed(2),
		shape.y.toFixed(2),
		shape.w.toFixed(2),
		shape.from.join('-'),
		shape.to.join('-')
	].join('-');

	doc.advancedAPI();

	try {
		doc.addShadingPattern(
			key,
			new doc.ShadingPattern(
				'axial',
				[shape.x, centerY, shape.x + shape.w, centerY],
				[
					{ offset: 0, color: shape.from },
					{ offset: 1, color: shape.to }
				]
			)
		);

		// The `sh` operator paints across the whole current clip region, so the
		// rectangle is added as a path and consumed as the clip by fill().
		doc.rect(shape.x, shape.y, shape.w, shape.h, null);
		doc.fill({ key, matrix: new doc.Matrix(1, 0, 0, 1, 0, 0) });
	} finally {
		doc.compatAPI();
	}
}

// Adds a rect path with per-corner radii ([tl, tr, br, bl]) to the current
// path. The app's spans round only their outer corners, so a uniform
// roundedRect would notch the edge where a marker meets its interval body.
function addRoundedRectPath(doc, { x, y, w, h }, radius = [0, 0, 0, 0]) {
	const [tl, tr, br, bl] = radius.map((value) => Math.max(0, Math.min(value, w / 2, h / 2)));
	const k = 0.5523; // control-point factor for a quarter-circle cubic

	doc.moveTo(x + tl, y);
	doc.lineTo(x + w - tr, y);
	if (tr) doc.curveTo(x + w - tr + tr * k, y, x + w, y + tr - tr * k, x + w, y + tr);
	doc.lineTo(x + w, y + h - br);
	if (br) doc.curveTo(x + w, y + h - br + br * k, x + w - br + br * k, y + h, x + w - br, y + h);
	doc.lineTo(x + bl, y + h);
	if (bl) doc.curveTo(x + bl - bl * k, y + h, x, y + h - bl + bl * k, x, y + h - bl);
	doc.lineTo(x, y + tl);
	if (tl) doc.curveTo(x, y + tl - tl * k, x + tl - tl * k, y, x + tl, y);
	doc.close();
}

function drawTimelineShape(doc, shape) {
	switch (shape.kind) {
		case 'rect': {
			// `border: 1px solid` with box-sizing: border-box paints inside the
			// box, so a box narrower than its two side borders is fully covered
			// by them — no tint shows through. Draw that case as a solid bar
			// instead of a degenerate zero-width stroke.
			const borderCovers = Boolean(shape.stroke) && shape.w <= TIMELINE.borderWidth * 2;
			const fill = borderCovers ? shape.stroke : shape.color;
			const radius = shape.radius ?? [0, 0, 0, 0];

			doc.setFillColor(fill[0], fill[1], fill[2]);
			addRoundedRectPath(doc, shape, radius);
			doc.fill();

			if (shape.stroke && !borderCovers) {
				// The stroke covers the outer ring of the box.
				doc.setDrawColor(shape.stroke[0], shape.stroke[1], shape.stroke[2]);
				doc.setLineWidth(1);
				addRoundedRectPath(
					doc,
					{ x: shape.x + 0.5, y: shape.y + 0.5, w: shape.w - 1, h: shape.h - 1 },
					radius.map((value) => value - 0.5)
				);
				doc.stroke();
			}
			return;
		}

		case 'circle': {
			doc.setFillColor(shape.color[0], shape.color[1], shape.color[2]);

			if (shape.stroke) {
				doc.setDrawColor(shape.stroke[0], shape.stroke[1], shape.stroke[2]);
				doc.setLineWidth(1);
				doc.circle(shape.cx, shape.cy, shape.r, 'FD');
			} else {
				doc.circle(shape.cx, shape.cy, shape.r, 'F');
			}
			return;
		}

		case 'polygon': {
			doc.setFillColor(shape.color[0], shape.color[1], shape.color[2]);
			const [[firstX, firstY], ...rest] = shape.points;
			doc.moveTo(firstX, firstY);
			for (const [x, y] of rest) doc.lineTo(x, y);
			doc.close();
			doc.fill();
			return;
		}

		case 'gradient':
			drawGradientShape(doc, shape);
			return;

		default:
			return;
	}
}

function drawTimelineShapes(doc, shapes, originX, originY) {
	for (const shape of shapes) {
		if (!shape.clip) {
			drawTimelineShape(doc, offsetShape(shape, originX, originY));
			continue;
		}

		doc.saveGraphicsState();
		clipToPath(doc, offsetClip(shape.clip, originX, originY));
		drawTimelineShape(doc, offsetShape(shape, originX, originY));
		doc.restoreGraphicsState();
	}
}

// Axis ticks are positioned in bar-area coordinates so they line up with the
// bars (the DOM axis is inset by its 8px padding, which misaligns them).
function drawTimelineAxis(doc, fontsLoaded, scale, x, y) {
	// .tick uses line-height 1.5, so 8px glyphs sit ~1.2px below the line box top.
	const textY = y + 4 + 1.2;

	setTextStyle(doc, fontsLoaded, { size: TIMELINE.axisFontSize, color: TIMELINE_COLORS.title });

	for (const tick of buildTimelineAxis(scale)) {
		doc.text(tick.label, x + TIMELINE.labelColumnWidth + tick.x, textY, {
			baseline: 'top',
			align: 'center',
			lineHeightFactor: LINE_HEIGHT_FACTOR
		});
	}

	return y + TIMELINE.axisRowHeight;
}

function drawTimelineRow(doc, fontsLoaded, row, x, y) {
	const rowBottom = y + row.height;
	const barX = x + TIMELINE.labelColumnWidth;

	// Every .event-row draws a top and a bottom border, so the boundary between
	// two rows is 2px — same as the DOM.
	drawLine(doc, x, y, x + TIMELINE_WIDTH, y);
	drawLine(doc, x, rowBottom, x + TIMELINE_WIDTH, rowBottom);
	// The label column's right border spans the row's content box, i.e. inside
	// the row borders.
	drawLine(
		doc,
		barX,
		y + TIMELINE.borderWidth,
		barX,
		rowBottom - TIMELINE.borderWidth,
		TIMELINE_COLORS.columnBorder
	);

	let cursor = y + labelBlockTop(row);

	setTextStyle(doc, fontsLoaded, { size: TIMELINE.typeFontSize, color: row.typeColor });
	setCharSpace(doc, TIMELINE.typeCharSpace);
	doc.text(row.typeLines, x + TIMELINE.labelPaddingX, cursor, {
		baseline: 'top',
		lineHeightFactor: LINE_HEIGHT_FACTOR
	});
	setCharSpace(doc, 0);
	cursor += row.typeLines.length * TIMELINE.typeFontSize * LINE_HEIGHT_FACTOR + TIMELINE.labelGap;

	setTextStyle(doc, fontsLoaded, { size: TIMELINE.titleFontSize, color: TIMELINE_COLORS.title });
	doc.text(row.titleLines, x + TIMELINE.labelPaddingX, cursor, {
		baseline: 'top',
		lineHeightFactor: LINE_HEIGHT_FACTOR
	});
	cursor += row.titleLines.length * TIMELINE.titleFontSize * LINE_HEIGHT_FACTOR + TIMELINE.labelGap;

	setTextStyle(doc, fontsLoaded, { size: TIMELINE.dateFontSize, color: TIMELINE_COLORS.date });
	doc.text(row.dateLines, x + TIMELINE.labelPaddingX, cursor, {
		baseline: 'top',
		lineHeightFactor: LINE_HEIGHT_FACTOR
	});

	// Bars are clipped to the bar lane (.event-bar-area overflow: hidden).
	if (row.shapes.length > 0) {
		doc.saveGraphicsState();
		clipToPath(doc, buildBarLaneClip(barX, y));
		drawTimelineShapes(doc, row.shapes, barX, y);
		doc.restoreGraphicsState();
	}

	return rowBottom;
}

// Draws the chart and returns the y cursor. `breakPage` is called when a row
// does not fit and must return the y cursor on the fresh page — the timeline
// paginates row by row instead of running off the bottom of the sheet.
function drawTimeline(doc, fontsLoaded, linkedEvents, startY, breakPage) {
	const { scale, hasValidDomain } = computeReportTimelineScale(linkedEvents);

	const rows = buildTimelineRows({
		linkedEvents,
		scale,
		wrapText: makeTextWrapper(doc, fontsLoaded)
	});

	let y = startY;

	if (hasValidDomain) {
		y = drawTimelineAxis(doc, fontsLoaded, scale, MARGIN_X, y);
	} else {
		// Without a resolvable date there is no meaningful domain, so the rows
		// keep their labels but the axis and bars are replaced by a note.
		setTextStyle(doc, fontsLoaded, { size: TIMELINE.axisFontSize, color: TIMELINE_COLORS.date });
		doc.text('No dated events to plot.', MARGIN_X + TIMELINE.labelColumnWidth + 10, y + 6, {
			baseline: 'top',
			lineHeightFactor: LINE_HEIGHT_FACTOR
		});
		y += TIMELINE.axisRowHeight;
	}

	for (const row of rows) {
		if (y + row.height > BOTTOM_LIMIT) {
			y = breakPage();
			if (hasValidDomain) {
				y = drawTimelineAxis(doc, fontsLoaded, scale, MARGIN_X, y);
			}
		}

		y = drawTimelineRow(doc, fontsLoaded, row, MARGIN_X, y);
	}

	return y;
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

		const leftOrder = Number.isFinite(Number(left?.sortOrder))
			? Number(left.sortOrder)
			: Number.MAX_SAFE_INTEGER;
		const rightOrder = Number.isFinite(Number(right?.sortOrder))
			? Number(right.sortOrder)
			: Number.MAX_SAFE_INTEGER;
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

async function readReportImageBlob(entry, fetchOptions) {
	const url = getMediaUrl(entry);
	if (!url) return null;

	let blob;
	if (isRemoteMedia(entry)) {
		const response = await fetch(url, { mode: 'cors', ...fetchOptions });
		if (!response.ok) return null;
		blob = await response.blob();
	} else {
		const buffer = await readAssetIfExists(url);

		if (!buffer) {
			// Local copy is gone (cleared store, moved project) — retry from the URL
			// the asset was imported from before giving up on this entry.
			const sourceUrl = getMediaSourceUrl(entry);
			if (!sourceUrl) return null;

			const response = await fetch(sourceUrl, { mode: 'cors', ...fetchOptions });
			if (!response.ok) return null;
			blob = await response.blob();
		} else {
			blob = new Blob([buffer], { type: imageMime(getMediaExtension(url)) });
		}
	}

	return blob;
}

// A media list can hold several candidates for the same picture — the sample
// seed stores a local copy first and the original remote URL after it. Try each
// in order so a missing local file, or a host that refuses CORS, still resolves
// to something embeddable instead of dropping the image entirely.
async function resolveFirstReportImage(record, prepareImage, fetchOptions) {
	const entries = normalizeMediaEntries(record?.media ?? []);

	for (const entry of entries) {
		if (!isImageMediaEntry(entry)) continue;

		try {
			const blob = await readReportImageBlob(entry, fetchOptions?.());
			if (blob) return await prepareImage(blob);
		} catch {
			// Unusable candidate — fall through to the next one.
		}
	}

	return null;
}

export function resolveCombinedReportImage(record) {
	return resolveFirstReportImage(
		record,
		async (blob) => {
			const bitmap = await createImageBitmap(blob);
			try {
				// A 170 pt image box needs about 720 pixels at 300 dpi.
				const scale = Math.min(1, 720 / Math.max(bitmap.width, bitmap.height));
				const width = Math.max(1, Math.round(bitmap.width * scale));
				const height = Math.max(1, Math.round(bitmap.height * scale));
				const canvas = new OffscreenCanvas(width, height);
				const context = canvas.getContext('2d', { alpha: false });
				context.fillStyle = '#ffffff';
				context.fillRect(0, 0, width, height);
				context.drawImage(bitmap, 0, 0, width, height);

				const jpeg = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 });
				return {
					data: new Uint8Array(await jpeg.arrayBuffer()),
					format: 'JPEG',
					alias: record.id,
					width: bitmap.width,
					height: bitmap.height
				};
			} finally {
				bitmap.close();
			}
		},
		() => ({ signal: AbortSignal.timeout?.(8000) })
	);
}

export async function createObjectReportDocument() {
	const { jsPDF } = await import('jspdf');
	const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
	const fontsLoaded = await loadFonts(doc);
	return { doc, fontsLoaded };
}

export function drawObjectReport({ doc, fontsLoaded }, { record, ownerName, image, linkedEvents }) {
	// Object metadata, followed by a mandatory break before the timeline.
	drawObjectInfoPage(doc, fontsLoaded, record, ownerName, image);

	if (linkedEvents.length > 0) {
		// Start the timeline on a fresh page.
		doc.addPage();
		let y = MARGIN_TOP;
		y = drawSectionHeader(doc, fontsLoaded, MARGIN_X, y, 'PROVENANCE TIMELINE');
		y += 14;

		// The timeline paginates row by row; continuation pages repeat the
		// section header and axis via `breakPage`.
		y = drawTimeline(doc, fontsLoaded, linkedEvents, y, () => {
			doc.addPage();
			const headerY = drawSectionHeader(
				doc,
				fontsLoaded,
				MARGIN_X,
				MARGIN_TOP,
				'PROVENANCE TIMELINE (CONTINUED)'
			);
			return headerY + 14;
		});
		y += 16;

		// Event cards — vector, never split across pages, repeated section
		// header only when a new page starts a new batch.
		let eventsHeaderDrawn = false;
		for (const event of linkedEvents) {
			const layout = computeEventCardLayout(doc, fontsLoaded, event, CONTENT_WIDTH);
			if (y + layout.height > BOTTOM_LIMIT) {
				doc.addPage();
				y = MARGIN_TOP;
				eventsHeaderDrawn = false;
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
}

export async function renderObjectReportPdf({ record, ownerName, imageDataUrl, linkedEvents }) {
	const report = await createObjectReportDocument();
	let image;

	if (imageDataUrl) {
		const dimensions = await getImageDimensions(imageDataUrl);
		image = {
			data: imageDataUrl,
			format: imageDataUrl.startsWith('data:image/png;') ? 'PNG' : 'JPEG',
			...dimensions
		};
	}

	drawObjectReport(report, { record, ownerName, image, linkedEvents });
	return report.doc;
}

export async function downloadObjectReport({ record, linkedEvents, selectOptions }) {
	const ownerName = resolveOwnerName(record, selectOptions);
	const imageDataUrl = await resolveFirstReportImage(record, async (blob) =>
		blobToDataUrl(await normalizeImageBlobForPdf(blob))
	);
	const doc = await renderObjectReportPdf({
		record,
		ownerName,
		imageDataUrl,
		linkedEvents: sortLinkedEventsChronologically(linkedEvents)
	});
	doc.save(buildObjectReportFileName(record));
}
