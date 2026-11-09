// Pure geometry for the vector provenance timeline in the object PDF report.
//
// The web timeline lays each event row out with HTML/CSS (flex, absolute
// positioning, clip-path, gradients). This module reproduces that geometry as
// plain numbers and shape descriptors so the report can draw the chart with
// real jsPDF vector primitives — selectable text, crisp bars — instead of
// rasterizing a screenshot of the DOM.
//
// Coordinate system: x is relative to the LEFT EDGE OF THE BAR AREA (the column
// right of the label column), y is relative to the TOP OF THE ROW. The caller
// translates both into page space. All values are design px, and the report
// draws at 1 design px = 1 pt.
//
// Everything here is framework-free: text measurement is injected via
// `wrapText`, so this can run without jsPDF or a DOM.

import { getEventTypeColor } from '$lib/config/event-types.js';
import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
import {
	computeTimelineScale,
	parseEdtfDate,
	parseIntervalWidthLegacy,
	parseTotalWidthLegacy
} from '$lib/components/timeline/timelineUtils.js';

// Mirrors the CSS of the app's timeline rows (label column, bar lane, text
// sizes and spacing), so the PDF reproduces the on-screen chart.
export const TIMELINE = {
	labelColumnWidth: 177, // .event-label width, including its 1px right border
	barAreaWidth: 358, // .event-bar-area
	borderWidth: 1,
	labelPaddingX: 10,
	labelPaddingY: 4,
	labelGap: 4, // .event-label flex gap
	rowMinHeight: 52, // .event-row min-height
	barHeight: 20, // .event-bar-area height
	barMarginY: 16, // .event-bar-area vertical margin
	axisRowHeight: 24, // .axis-row: 16px axis + 4px padding top/bottom
	axisFontSize: 8,
	typeFontSize: 8,
	titleFontSize: 10,
	dateFontSize: 8,
	typeCharSpace: 0.16 // .event-type letter-spacing
};

export const TIMELINE_WIDTH = TIMELINE.labelColumnWidth + TIMELINE.barAreaWidth;
export const LINE_HEIGHT_FACTOR = 1.2; // every timeline text block uses 1.2

// .event-label content box: width minus its right border and horizontal padding.
export const TEXT_WRAP_WIDTH =
	TIMELINE.labelColumnWidth - TIMELINE.borderWidth - TIMELINE.labelPaddingX * 2;

// The bar lane is a flex item with an explicit height and vertical margins, so
// it is aligned to the row's content-box top (the row borders sit outside it).
export const BAR_LANE_TOP = TIMELINE.borderWidth + TIMELINE.barMarginY;
export const BAR_CENTER_Y = BAR_LANE_TOP + TIMELINE.barHeight / 2;

// The app draws an open/unknown interval tail as a fixed 100px stub, which on
// its several-hundred-pixel lane is roughly a tenth of the width. The report's
// lane is only 358px, so a 100px stub would swallow a third of it and, worse,
// force the date domain to pad by the time equivalent of 100px — stretching the
// range far past the last event. Scaling the stub with the lane keeps both the
// glyph and the framing in proportion with the app.
export const OPEN_TAIL_RATIO = 0.1;
export const OPEN_TAIL_WIDTH = Math.round(TIMELINE.barAreaWidth * OPEN_TAIL_RATIO);

// TimeLineSpanDate collapses a span up to 3px wide to `.toosmall`: a fixed
// 3px-wide, full-height bar. TimelineSpanInterval hides its body below the same
// 3px width. The report mirrors both thresholds so the glyphs match the app.
const MIN_BAR_WIDTH = 3;
const POINT_BAR_WIDTH = 3;

// .radius-base / .radius-start / .radius-end on TimeLineSpanDate's span. Only
// the outer corners are rounded, so a marker meets its interval body squarely.
const BASE_RADIUS = 3;
const ENDPOINT_RADIUS = 2;

export const TIMELINE_COLORS = {
	rowBorder: [213, 214, 208], // #D5D6D0 — .event-row borders
	columnBorder: [203, 204, 196], // #CBCCC4 — label column / axis separator
	title: [41, 41, 39], // #292927 — .event-title, .tick
	date: [86, 89, 92], // rgba(29,34,38,.75) composited on white
	white: [255, 255, 255]
};

function hexToRgb(hex) {
	const normalized = String(hex ?? '').replace('#', '');
	if (normalized.length !== 6) return [122, 122, 118];
	const value = Number.parseInt(normalized, 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

// CSS `rgb(from <color> r g b / <alpha>)` over the white page.
function blendOnWhite(color, alpha) {
	return color.map((channel) => Math.round(channel * alpha + 255 * (1 - alpha)));
}

// .simpleView tints qualified dates to 50% and outlines them with the full
// colour. The report always runs with the store's default simpleView mode on,
// exactly as the object page's row component does.
function usesSimpleViewStyling(value, simpleView) {
	if (!simpleView) return false;
	return Boolean(value?.approximate || value?.uncertain || value?.unspecified);
}

// TimelineSpanInterval dims the whole body to 50% (`--color-type-opacity`)
// when both endpoints carry a qualifier.
function isQualified(value) {
	return Boolean(value?.approximate || value?.uncertain || value?.unspecified);
}

// clip-path dart used by open intervals, in absolute bar-area coordinates.
function openDartPoints(x, y, w, h, position) {
	if (position === 'start') {
		return [
			[x + w * 0.2, y],
			[x + w, y],
			[x + w, y + h],
			[x + w * 0.2, y + h],
			[x, y + h / 2]
		];
	}

	return [
		[x, y],
		[x + w * 0.8, y],
		[x + w, y + h / 2],
		[x + w * 0.8, y + h],
		[x, y + h]
	];
}

// Endpoint marker (TimeLineSpanDate). Returns how far the flex row advances,
// which is the marker's own width — a `.toosmall` bar overflows its zero-width
// box rather than widening it.
function pushMarker(shapes, { valueParsed, position, x, scale, color, simpleViewStyle }) {
	// Open/unknown bounds have no coordinate and are never rendered as markers.
	if (!valueParsed?.start || !valueParsed?.end) return 0;

	const width = scale(valueParsed.end) - scale(valueParsed.start);
	const tooSmall = !Number.isFinite(width) || width <= MIN_BAR_WIDTH;

	const fill = simpleViewStyle ? blendOnWhite(color, 0.5) : color;
	const stroke = simpleViewStyle ? color : null;

	// radius-start / radius-end round only the corners facing away from the
	// interval body; a standalone date uses radius-base on all four.
	const radius =
		position === 'start'
			? [ENDPOINT_RADIUS, 0, 0, ENDPOINT_RADIUS]
			: position === 'end'
				? [0, ENDPOINT_RADIUS, ENDPOINT_RADIUS, 0]
				: [BASE_RADIUS, BASE_RADIUS, BASE_RADIUS, BASE_RADIUS];

	if (tooSmall) {
		// `.toosmall` — a fixed 3px bar. A start marker is shifted left so it
		// ends at the interval instead of overlapping it, and the zero-width
		// wrapper consumes nothing in the row.
		shapes.push({
			kind: 'rect',
			x: position === 'start' ? x - POINT_BAR_WIDTH : x,
			y: BAR_LANE_TOP,
			w: POINT_BAR_WIDTH,
			h: TIMELINE.barHeight,
			color: fill,
			stroke,
			radius
		});
		return 0;
	}

	shapes.push({
		kind: 'rect',
		x,
		y: BAR_LANE_TOP,
		w: width,
		h: TIMELINE.barHeight,
		color: fill,
		stroke,
		radius
	});
	return width;
}

// Interval body (TimelineSpanInterval): solid when both ends are known, a dart
// for open ends, a fade for unknown ends. A defined body is tinted to 50% when
// both ends are qualified. Returns the width it consumed.
function pushInterval(shapes, { intervalWidth, x, color, dimmed }) {
	if (!intervalWidth) return 0;

	const width = intervalWidth.width;
	if (!Number.isFinite(width)) return 0;
	// The wrapper keeps its width, but `{#if intervalWidth.width >= 3}` hides
	// the body and its separators below 3px.
	if (width < MIN_BAR_WIDTH) return Math.max(0, width);

	const { type, position } = intervalWidth;
	const y = BAR_LANE_TOP;
	const height = TIMELINE.barHeight;

	let clip = null;

	if (type === 'open') {
		clip = openDartPoints(x, y, width, height, position);
		shapes.push({ kind: 'polygon', points: clip, color });
	} else if (type === 'unknown') {
		// The tail fades out towards its open side. The page is white, so fading
		// to white is visually identical to fading to transparent and avoids
		// needing a soft mask. `from` is the left edge, `to` the right edge — the
		// same direction as the CSS gradient it mirrors.
		const [from, to] =
			position === 'start' ? [TIMELINE_COLORS.white, color] : [color, TIMELINE_COLORS.white];
		shapes.push({ kind: 'gradient', x, y, w: width, h: height, from, to });
	} else {
		// `.defined` paints at --color-type-opacity, i.e. 0.5 when both ends
		// are qualified. Open/unknown tails above always stay opaque.
		shapes.push({
			kind: 'rect',
			x,
			y,
			w: width,
			h: height,
			color: dimmed ? blendOnWhite(color, 0.5) : color
		});
	}

	// `border-start border-end border-white` — 1px separators painted over the
	// fill, clipped to the dart for open intervals exactly like clip-path does.
	const border = {
		kind: 'rect',
		y,
		w: TIMELINE.borderWidth,
		h: height,
		color: TIMELINE_COLORS.white,
		clip
	};
	shapes.push({ ...border, x });
	shapes.push({ ...border, x: x + width - TIMELINE.borderWidth });

	return width;
}

// parseTotalWidth resolves to NaN for intervals whose bounds are Infinity, so
// the anchor falls back to the interval block's own start and finally to 0 —
// the same resolution the DOM gets from an invalid `inset-inline-start`.
function resolveBarStart(totalWidth, intervalWidth) {
	if (Number.isFinite(totalWidth?.start)) return totalWidth.start;
	if (Number.isFinite(intervalWidth?.start)) return intervalWidth.start;
	return 0;
}

function buildBarShapes({ event, parsedEDTF, intervalWidth, totalWidth, scale, simpleView }) {
	const shapes = [];
	if (!parsedEDTF?.values) return shapes;

	const color = hexToRgb(getEventTypeColor(event?.eventType));
	let x = resolveBarStart(totalWidth, intervalWidth);

	if (parsedEDTF.type === 'Interval') {
		const [startValue, endValue] = parsedEDTF.values;
		const [startParsed, endParsed] = parsedEDTF.valuesParsed;
		const dimmed = isQualified(startValue) && isQualified(endValue);

		if (startValue && startValue !== Infinity) {
			x += pushMarker(shapes, {
				valueParsed: startParsed,
				position: 'start',
				x,
				scale,
				color,
				simpleViewStyle: usesSimpleViewStyling(startValue, simpleView)
			});
		}

		x += pushInterval(shapes, { intervalWidth, x, color, dimmed });

		if (endValue && endValue !== Infinity) {
			pushMarker(shapes, {
				valueParsed: endParsed,
				position: 'end',
				x,
				scale,
				color,
				simpleViewStyle: usesSimpleViewStyling(endValue, simpleView)
			});
		}
	} else {
		pushMarker(shapes, {
			valueParsed: parsedEDTF.valuesParsed[0],
			position: null,
			x,
			scale,
			color,
			simpleViewStyle: usesSimpleViewStyling(parsedEDTF, simpleView)
		});
	}

	return shapes;
}

// The report's date → x scale: the app's scale logic driven by the report's own
// lane width and proportional tail, so the chart is framed the way the app
// frames it rather than padding for a 100px tail on a 358px lane.
export function computeReportTimelineScale(linkedEvents) {
	return computeTimelineScale({
		linkedEvents,
		vizViewportWidth: TIMELINE.barAreaWidth,
		openTailWidth: OPEN_TAIL_WIDTH
	});
}

// Axis ticks as { x, label } pairs, positioned in bar-area coordinates so they
// line up with the bars.
export function buildTimelineAxis(scale, count = 9) {
	const format = scale.tickFormat(count);

	return scale.ticks(count).map((tick) => ({
		x: scale(tick),
		label: format(tick)
	}));
}

// One entry per event row, in the order they should be drawn.
//
// `wrapText(text, fontSize, maxWidth) => string[]` is injected so the report can
// measure with the embedded Inter face; without it each string stays on one
// line and the row keeps its minimum height.
export function buildTimelineRows({ linkedEvents, scale, wrapText, simpleView = true }) {
	const wrap = typeof wrapText === 'function' ? wrapText : (text) => [String(text ?? '')];
	const events = Array.isArray(linkedEvents) ? linkedEvents : [];

	return events.map((event) => {
		const type = String(event?.eventType ?? '').trim() || '—';
		const title = String(event?.eventTitle ?? '').trim() || 'Untitled event';
		const date = getEventDatePhrase(event?.eventDateEdtf);

		const typeLines = wrap(type, TIMELINE.typeFontSize, TEXT_WRAP_WIDTH, TIMELINE.typeCharSpace);
		const titleLines = wrap(title, TIMELINE.titleFontSize, TEXT_WRAP_WIDTH);
		const dateLines = wrap(date, TIMELINE.dateFontSize, TEXT_WRAP_WIDTH);

		const blockHeight =
			typeLines.length * TIMELINE.typeFontSize * LINE_HEIGHT_FACTOR +
			TIMELINE.labelGap +
			titleLines.length * TIMELINE.titleFontSize * LINE_HEIGHT_FACTOR +
			TIMELINE.labelGap +
			dateLines.length * TIMELINE.dateFontSize * LINE_HEIGHT_FACTOR;

		// min-height applies to the row's content box, and the row's own 1px
		// top/bottom borders are added on top of it.
		const contentHeight = Math.max(TIMELINE.rowMinHeight, TIMELINE.labelPaddingY * 2 + blockHeight);

		const parsedEDTF = parseEdtfDate(event);
		const intervalWidth = parseIntervalWidthLegacy(parsedEDTF, scale, OPEN_TAIL_WIDTH);
		const totalWidth = parseTotalWidthLegacy(parsedEDTF, scale, OPEN_TAIL_WIDTH);

		return {
			height: contentHeight + TIMELINE.borderWidth * 2,
			contentHeight,
			blockHeight,
			barStart: resolveBarStart(totalWidth, intervalWidth),
			typeLines,
			titleLines,
			dateLines,
			typeColor: hexToRgb(getEventTypeColor(event?.eventType)),
			shapes: buildBarShapes({
				event,
				parsedEDTF,
				intervalWidth,
				totalWidth,
				scale,
				simpleView
			})
		};
	});
}

// .event-label stretches to the row's content box and centres its text block
// inside its own padding box.
export const labelBlockTop = (row) =>
	TIMELINE.borderWidth +
	TIMELINE.labelPaddingY +
	(row.contentHeight - TIMELINE.labelPaddingY * 2 - row.blockHeight) / 2;

// The bar lane is a fixed 358 × 20 box that clips its content
// (.event-bar-area { overflow: hidden }). `x` is the lane's left edge in the
// caller's coordinate space, `rowTop` the row's top edge.
export const buildBarLaneClip = (x, rowTop) => ({
	kind: 'rect',
	x,
	y: rowTop + BAR_LANE_TOP,
	w: TIMELINE.barAreaWidth,
	h: TIMELINE.barHeight
});
