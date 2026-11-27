function getChronologicalTime(link, field) {
	const value = link?.[field];
	const time = value ? new Date(value).getTime() : Number.NaN;
	return Number.isFinite(time) ? time : Number.POSITIVE_INFINITY;
}

function compareChronologicalTime(left, right, field) {
	const leftTime = getChronologicalTime(left, field);
	const rightTime = getChronologicalTime(right, field);
	return leftTime === rightTime ? 0 : leftTime < rightTime ? -1 : 1;
}

export function compareObjectEventsChronologically(left, right) {
	const endDifference = compareChronologicalTime(left, right, 'eventDateFilterEnd');
	if (endDifference !== 0) return endDifference;

	const startDifference = compareChronologicalTime(left, right, 'eventDateFilterStart');
	if (startDifference !== 0) return startDifference;

	return String(left.id).localeCompare(String(right.id));
}
