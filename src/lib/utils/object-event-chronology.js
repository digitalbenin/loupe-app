import { parseTimelineEdtf } from './edtf.js';

const MILLISECONDS_PER_DAY = 86_400_000;

function getChronologicalTime(stored, fallback) {
	if (Number.isFinite(stored)) return stored;
	if (!Number.isFinite(fallback)) return Number.POSITIVE_INFINITY;

	// Match the day precision of the stored sort dates.
	return Math.floor(fallback / MILLISECONDS_PER_DAY) * MILLISECONDS_PER_DAY;
}

function getChronologicalBounds(link) {
	const start = new Date(link?.eventDateFilterStart || '').getTime();
	const end = new Date(link?.eventDateFilterEnd || '').getTime();
	if (Number.isFinite(start) && Number.isFinite(end)) return { start, end };

	const timelineDate = parseTimelineEdtf(link?.eventDateEdtf);
	const type = timelineDate?.parsed.type;
	const date = timelineDate?.date;
	const fallbackStart = type === 'Interval' ? date.lower?.min : type === 'Date' ? date.min : null;
	const fallbackEnd = type === 'Interval' ? date.upper?.max : type === 'Date' ? date.max : null;

	return {
		start: getChronologicalTime(start, fallbackStart),
		end: getChronologicalTime(end, fallbackEnd)
	};
}

export function compareObjectEventsChronologically(left, right) {
	const leftBounds = getChronologicalBounds(left);
	const rightBounds = getChronologicalBounds(right);
	if (leftBounds.end !== rightBounds.end) return leftBounds.end < rightBounds.end ? -1 : 1;

	if (leftBounds.start !== rightBounds.start) return leftBounds.start < rightBounds.start ? -1 : 1;

	return String(left.id).localeCompare(String(right.id));
}
