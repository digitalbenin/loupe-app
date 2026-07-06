import edtf, { parse } from 'edtf';
import { getDateFromDateTime } from '$lib/utils/timeline.js';

export const OBJECT_PREVIEW_WIDTH = 200;
export const EVENT_SPAN_HEIGHT = 20;
export const INTERVAL_OPEN_UNKNOWN = 100;
export const MARGIN = 24;

export const parseEdtfDate = (event) => {
	if (!event?.eventDateEdtf) return null;
	let parsed, partsedEdtf;
	try {
		parsed = parse(event.eventDateEdtf);
		partsedEdtf = edtf(event.eventDateEdtf);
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

export const parseIntervalWidth = (parsedEDTF, xScale) => {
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

export const parseTotalWidth = (parsedEDTF, xScale) => {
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
				start: xScale(end.start) - INTERVAL_OPEN_UNKNOWN,
				width: INTERVAL_OPEN_UNKNOWN + (xScale(end.end) - xScale(end.start))
			};
		} else if ((end.start === Infinity || end.start === null) && start.start) {
			return {
				start: xScale(start.start),
				width: INTERVAL_OPEN_UNKNOWN + (xScale(start.end) - xScale(start.start))
			};
		}
	} else {
		return {
			start: xScale(parsedEDTF.valuesParsed[0].start),
			width: xScale(parsedEDTF.valuesParsed[0].end) - xScale(parsedEDTF.valuesParsed[0].start)
		};
	}
};
