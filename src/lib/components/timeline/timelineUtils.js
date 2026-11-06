import edtf, { parse } from 'edtf';
import { parse as edtfTsParse, formatHuman } from '@edtf-ts/core';
import { extent } from 'd3-array';
import { scaleTime } from 'd3-scale';
import { getDateFromDateTime, mapEDTF } from '$lib/utils/timeline.js';

export const OBJECT_PREVIEW_WIDTH = 275;
export const EVENT_SPAN_HEIGHT = 20;
export const INTERVAL_OPEN_UNKNOWN = 100;
export const MARGIN = 24;

// The EDTF parser rejects an interval with identical endpoints. It denotes
// the same span as the endpoint itself, including its precision/qualifiers.
export const normalizeTimelineEdtf = (value) => {
	if (typeof value !== 'string') return value;
	const parts = value.split('/');
	return parts.length === 2 && parts[0] && parts[0] === parts[1] ? parts[0] : value;
};

export const isInterval = (edtfDate) =>
	typeof edtfDate === 'object' && edtfDate !== null && ('lower' in edtfDate || 'upper' in edtfDate);

export const formatParsedEdtfDate = (edtfDate) => {
	if (isInterval(edtfDate)) {
		return [
			{
				start:
					edtfDate.lower === Infinity
						? Infinity
						: edtfDate.lower?.min || edtfDate.lower?.min === 0
							? edtfDate.lower.min
							: null,
				end:
					edtfDate.lower === Infinity
						? Infinity
						: edtfDate.lower?.max || edtfDate.lower?.max === 0
							? edtfDate.lower.max
							: null
			},
			{
				start:
					edtfDate.upper === Infinity
						? Infinity
						: edtfDate.upper?.min || edtfDate.upper?.min === 0
							? edtfDate.upper.min
							: null,
				end:
					edtfDate.upper === Infinity
						? Infinity
						: edtfDate.upper?.max || edtfDate.upper?.max === 0
							? edtfDate.upper.max
							: null
			}
		];
	}

	return [
		{
			start: edtfDate.min,
			end: edtfDate.max
		}
	];
};

export const parseEdtfDate = (event) => {
	if (!event?.eventDateEdtf) return null;
	let parsed, partsedEdtf;
	try {
		const value = normalizeTimelineEdtf(event.eventDateEdtf);
		parsed = parse(value);
		partsedEdtf = edtf(value);
	} catch {
		return null;
	}
	if (parsed.type === 'Date') {
		return {
			...parsed,
			valuesParsed: [
				{
					start: getDateFromDateTime(partsedEdtf.min),
					end: getDateFromDateTime(partsedEdtf.max)
				}
			]
		};
	} else if (parsed.type === 'Interval') {
		return {
			...parsed,
			valuesParsed: [
				{
					start:
						partsedEdtf.lower === Infinity
							? Infinity
							: partsedEdtf.lower?.min
								? getDateFromDateTime(partsedEdtf.lower?.min)
								: null,
					end:
						partsedEdtf.lower === Infinity
							? Infinity
							: partsedEdtf.lower?.max
								? getDateFromDateTime(partsedEdtf.lower?.max)
								: null
				},
				{
					start:
						partsedEdtf.upper === Infinity
							? Infinity
							: partsedEdtf.upper?.min
								? getDateFromDateTime(partsedEdtf.upper?.min)
								: null,
					end:
						partsedEdtf.upper === Infinity
							? Infinity
							: partsedEdtf.upper?.max
								? getDateFromDateTime(partsedEdtf.upper?.max)
								: null
				}
			]
		};
	}
};

// `openTailWidth` is the pixel length drawn for an open/unknown interval end.
// It defaults to the app's 100px but is injectable so narrower render targets
// (the PDF report) can keep the tail in proportion with their own lane.
export const parseIntervalWidthLegacy = (parsedEDTF, xScale, openTailWidth = INTERVAL_OPEN_UNKNOWN) => {
	if (!parsedEDTF) return false;
	if (parsedEDTF.type === 'Interval') {
		const start = parsedEDTF.valuesParsed[0];
		const end = parsedEDTF.valuesParsed[1];
		if (start.end && end.start) {
			return {
				width: xScale(end.start) - xScale(start.end),
				type: 'defined',
				position: 'between',
				start: xScale(start.end)
			};
		} else if (start.start === Infinity && start.end === Infinity) {
			return {
				width: openTailWidth,
				type: 'open',
				position: 'start',
				start: xScale(end.start) - openTailWidth
			};
		} else if (end.start === Infinity && end.end === Infinity) {
			return {
				width: openTailWidth,
				type: 'open',
				position: 'end',
				start: xScale(start.end)
			};
		} else if (!start.start && !start.end) {
			return {
				width: openTailWidth,
				type: 'unknown',
				position: 'start',
				start: xScale(end.start) - openTailWidth
			};
		} else if (!end.start && !end.end) {
			return {
				width: openTailWidth,
				type: 'unknown',
				position: 'end',
				start: xScale(start.end)
			};
		} else {
			return false;
		}
	} else {
		return false;
	}
};

export const parseIntervalWidth = (formattedEDTF, isInterval, xScale) => {
	if (!formattedEDTF?.[0] || (isInterval && !formattedEDTF[1])) return false;
	if (isInterval) {
		const start = formattedEDTF[0];
		const end = formattedEDTF[1];
		if (start.end && end.start) {
			return {
				width: xScale(end.start) - xScale(start.end),
				type: 'defined',
				position: 'between',
				start: xScale(start.end)
			};
		} else if (start.start === Infinity && start.end === Infinity) {
			return {
				width: INTERVAL_OPEN_UNKNOWN,
				type: 'open',
				position: 'start',
				start: xScale(end.start) - INTERVAL_OPEN_UNKNOWN
			};
		} else if (end.start === Infinity && end.end === Infinity) {
			return {
				width: INTERVAL_OPEN_UNKNOWN,
				type: 'open',
				position: 'end',
				start: xScale(start.end)
			};
		} else if (!start.start && !start.end) {
			return {
				width: INTERVAL_OPEN_UNKNOWN,
				type: 'unknown',
				position: 'start',
				start: xScale(end.start) - INTERVAL_OPEN_UNKNOWN
			};
		} else if (!end.start && !end.end) {
			return {
				width: INTERVAL_OPEN_UNKNOWN,
				type: 'unknown',
				position: 'end',
				start: xScale(start.end)
			};
		} else {
			return false;
		}
	} else {
		return false;
	}
};

export const parseTotalWidthLegacy = (parsedEDTF, xScale, openTailWidth = INTERVAL_OPEN_UNKNOWN) => {
	if (!parsedEDTF) return { start: 0, width: 0 };
	if (parsedEDTF.type === 'Interval') {
		const start = parsedEDTF.valuesParsed[0];
		const end = parsedEDTF.valuesParsed[1];
		if (start.start && end.end) {
			return {
				start: xScale(start.start),
				width: xScale(end.end) - xScale(start.start)
			};
		} else if ((start.start === Infinity || start.start === null) && end.end) {
			return {
				start: xScale(end.start) - openTailWidth,
				width: openTailWidth + (xScale(end.end) - xScale(end.start))
			};
		} else if ((end.start === Infinity || end.start === null) && start.start) {
			return {
				start: xScale(start.start),
				width: openTailWidth + (xScale(start.end) - xScale(start.start))
			};
		}
	} else {
		return {
			start: xScale(parsedEDTF.valuesParsed[0].start),
			width: xScale(parsedEDTF.valuesParsed[0].end) - xScale(parsedEDTF.valuesParsed[0].start)
		};
	}
};
export const parseTotalWidth = (formattedEDTF, isInterval, xScale) => {
	if (!formattedEDTF?.[0] || (isInterval && !formattedEDTF[1])) {
		return { start: 0, end: 0, width: 0 };
	}
	if (isInterval) {
		const start = formattedEDTF[0];
		const end = formattedEDTF[1];

		if (start.start === Infinity || start.start === null) {
			return {
				start: xScale(end.start) - INTERVAL_OPEN_UNKNOWN,
				end: xScale(end.end),
				width: INTERVAL_OPEN_UNKNOWN + (xScale(end.end) - xScale(end.start))
			};
		} else if (end.start === Infinity || end.start === null) {
			return {
				start: xScale(start.start),
				end: xScale(start.end) + INTERVAL_OPEN_UNKNOWN,
				width: INTERVAL_OPEN_UNKNOWN + (xScale(start.end) - xScale(start.start))
			};
		} else {
			return {
				start: xScale(start.start),
				end: xScale(end.end),
				width: xScale(end.end) - xScale(start.start)
			};
		}
	} else {
		return {
			start: xScale(formattedEDTF[0].start),
			end: xScale(formattedEDTF[0].end),
			width: xScale(formattedEDTF[0].end) - xScale(formattedEDTF[0].start)
		};
	}
};

// Earliest and latest resolvable instant across a flat list of linked events.
// Unparseable/absent EDTF values are ignored. `beginOfTheBegin`/`endOfTheEnd`
// are the outermost bounds of an EDTF value, so a year spans Jan 1 → Dec 31.
export const extractEventDateBounds = (linkedEvents) => {
	const min = [];
	const max = [];

	for (const event of Array.isArray(linkedEvents) ? linkedEvents : []) {
		if (!event?.eventDateEdtf) continue;

		let mapped;
		try {
			mapped = mapEDTF(edtf(normalizeTimelineEdtf(event.eventDateEdtf)));
		} catch {
			continue;
		}

		if (mapped?.beginOfTheBegin) min.push(mapped.beginOfTheBegin);
		if (mapped?.endOfTheEnd) max.push(mapped.endOfTheEnd);
	}

	return { min, max };
};

// The single source of truth for the timeline's date → x mapping.
//
// Both the interactive timeline (via the store) and the PDF report (which needs
// the mapping without a DOM) must agree exactly, otherwise vectors drawn into
// the PDF drift away from the bars rendered in the app.
//
// `vizViewportWidth` is the pixel width of the plotting area: the store derives
// it from the scroll container, the report passes its fixed page geometry.
// Returns the resolved scale plus the intermediate domain/range values.
export const computeTimelineScale = ({
	linkedEvents = [],
	vizViewportWidth = 0,
	fit = true,
	zoom = 1,
	openTailWidth = INTERVAL_OPEN_UNKNOWN
} = {}) => {
	const { min, max } = extractEventDateBounds(linkedEvents);
	const domain = extent([...min, ...max]);
	const hasValidDomain = domain[0] != null && domain[1] != null;

	const maxRange = fit ? vizViewportWidth : Math.max(vizViewportWidth, vizViewportWidth * zoom);
	const range = [0, maxRange];

	// Padding is measured against an un-niced copy of the scale, because
	// `.nice()` on the final scale can shave the ends of the domain.
	const scaleBackup = scaleTime().domain(domain).range(range);

	let finalDomain;
	if (hasValidDomain) {
		// Grow the domain by the duration that an open/unknown tail occupies, so
		// those tails fit inside the range instead of being clipped by the lane.
		const span = scaleBackup.invert(openTailWidth).getTime() - scaleBackup.invert(0).getTime();
		finalDomain = [new Date(domain[0].getTime() - span), new Date(domain[1].getTime() + span)];
	} else {
		finalDomain = [new Date(), new Date()];
	}

	const finalRange = fit
		? [0, vizViewportWidth]
		: [0, Math.max(vizViewportWidth, range[1] + 2 * openTailWidth)];

	const scale = scaleTime().domain(finalDomain).range(finalRange).nice();

	return { domain, hasValidDomain, maxRange, range, finalDomain, finalRange, scale };
};


export function edtfToHumanReadable(edtfDate) {
	const parsed = safeParseEDTF(edtfDate); // Ensure the date is valid before formatting
	if (parsed) {
		const parsedResult = edtfTsParse(parsed.edtf);
		if (parsedResult.success) {
			return formatHuman(parsedResult.value);
		} else {
			return edtfDate; // fallback to the original string if parsing fails
		}
	}
	return edtfDate; // fallback to the original string if parsing fails
}

export function safeParseEDTF(dateString) {
	try {
		const parsedDate = edtf(normalizeTimelineEdtf(dateString));
		return parsedDate;
	} catch {
		console.warn(`Parsing error for: ${dateString}`);
		return undefined;
	}
}
