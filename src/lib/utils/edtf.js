import edtf, { parse } from 'edtf';

export const EDTF_INTERVAL_OPTIONS = {
	level: 1,
	types: ['Interval']
};

export const EDTF_INTERVAL_TIME_REASON = 'Time of day is excluded for EDTF intervals at level 1.';
export const EDTF_SINGLE_TIME_REASON = 'Time is available only for exact single dates with day precision.';

// Identical endpoints represent the same span as the endpoint itself.
export function normalizeTimelineEdtf(value) {
	if (typeof value !== 'string') return value;
	const parts = value.split('/');
	return parts.length === 2 && parts[0] && parts[0] === parts[1] ? parts[0] : value;
}

export function parseTimelineEdtf(value) {
	if (!value) return null;

	try {
		const parsed = parse(normalizeTimelineEdtf(value));
		return { parsed, date: edtf(parsed) };
	} catch {
		return null;
	}
}

const EMPTY_VALUE_SUMMARY = 'No EDTF value set';
const EMPTY_INTERVAL_SUMMARY = 'No EDTF period set';
const INVALID_INTERVAL_ERROR =
	'Enter a valid level 1 EDTF interval like 1985/1986, 1985-04/.., /1985-04, 201X/2020, or 1985-XX-XX/1986.';
const INVALID_VALUE_ERROR =
	'Enter a valid level 0 or level 1 EDTF value like 1985, 1985-04-12, 1985-04-12T23:20:30, 201X, 1985-04-XX, or 1985-04-12?.';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const QUALIFIER_LABELS = {
	'?': 'uncertain',
	'~': 'approximate',
	'%': 'uncertain and approximate'
};

const CUSTOM_LEVEL1_ENDPOINT =
	/^(?<year>Y-?\d{5,}|-?\d{4}|-?\d{3}X|-?\d{2}XX)(?:-(?<month>\d{2}|XX)(?:-(?<day>\d{2}|XX))?)?(?<qualifier>[?~%])?$/;
const EXACT_DATETIME = /^(?<date>-?\d{4}-\d{2}-\d{2})T(?<time>\d{2}:\d{2}(?::\d{2})?)$/;
const TIME_PART = /^\d{2}:\d{2}(?::\d{2})?$/;

const toTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');
const splitInterval = (value) => {
	const slashIndex = value.indexOf('/');
	return slashIndex === -1 ? [value, ''] : [value.slice(0, slashIndex), value.slice(slashIndex + 1)];
};
const normalizeTime = (time) => (time.length === 5 ? `${time}:00` : time);
const isPaddedInteger = (value) => /^\d{2}$/.test(value);
const isFullySpecifiedFourDigitYear = (year) => /^-?\d{4}$/.test(year);

const createKnownBound = () => ({
	kind: 'known',
	precision: 'day',
	year: '',
	month: '01',
	day: '01',
	qualifier: ''
});

const createEmptyModels = () => ({
	period: createEmptyEdtfIntervalModel(),
	single: createEmptyEdtfSingleModel()
});

const createValidationResult = ({ isValid, isEmpty, canonical, summary, error }) => ({
	isValid,
	isEmpty,
	canonical,
	summary,
	error
});

const createParsedResult = (supported, kind, canonical, models) => ({
	supported,
	kind,
	canonical,
	models
});

function parseKnownBound(value) {
	const match = value.match(CUSTOM_LEVEL1_ENDPOINT);
	if (!match?.groups) {
		return null;
	}

	const { year, month = '', day = '', qualifier = '' } = match.groups;
	return {
		kind: 'known',
		year,
		month,
		day,
		precision: day ? 'day' : month ? 'month' : 'year',
		qualifier
	};
}

function normalizeBoundPart(value) {
	const normalized = toTrimmedString(value).toUpperCase();
	if (!normalized || normalized === '00') {
		return null;
	}

	return normalized === 'XX' ? 'XX' : normalized.padStart(2, '0');
}

function serializeBound(bound, partial = false) {
	if (!bound || bound.kind === 'unknown') {
		return '';
	}

	if (bound.kind === 'open') {
		return '..';
	}

	const year = toTrimmedString(bound.year);
	if (!year) {
		return partial ? '' : null;
	}

	let result = year;
	for (const partName of ['month', 'day']) {
		if (bound.precision === 'year' || (bound.precision === 'month' && partName === 'day')) {
			break;
		}

		const part = normalizeBoundPart(bound[partName]);
		if (!part) {
			return partial ? `${result}-` : null;
		}

		result += `-${part}`;
	}

	return `${result}${bound.qualifier ?? ''}`;
}

function monthLabel(month) {
	return MONTH_LABELS[Number(month) - 1] ?? month;
}

function formatMaskedYearLabel(year) {
	const normalized = toTrimmedString(year);

	if (/^\d{3}X$/.test(normalized)) {
		return `${normalized.slice(0, 3)}0s`;
	}

	if (/^\d{2}XX$/.test(normalized)) {
		const centuryNumber = Number.parseInt(normalized.slice(0, 2), 10) + 1;
		const suffix =
			centuryNumber % 100 >= 11 && centuryNumber % 100 <= 13
				? 'th'
				: centuryNumber % 10 === 1
					? 'st'
					: centuryNumber % 10 === 2
						? 'nd'
						: centuryNumber % 10 === 3
							? 'rd'
							: 'th';

		return `${centuryNumber}${suffix} century`;
	}

	if (/^-\d{3}X$/.test(normalized)) {
		return `${normalized.slice(1, 4)}0s BCE`;
	}

	if (/^-\d{2}XX$/.test(normalized)) {
		const centuryNumber = Number.parseInt(normalized.slice(1, 3), 10);
		const suffix =
			centuryNumber % 100 >= 11 && centuryNumber % 100 <= 13
				? 'th'
				: centuryNumber % 10 === 1
					? 'st'
					: centuryNumber % 10 === 2
						? 'nd'
						: centuryNumber % 10 === 3
							? 'rd'
							: 'th';

		return `${centuryNumber}${suffix} century BCE`;
	}

	return normalized;
}

function formatKnownBound(bound) {
	if (!bound) {
		return '';
	}

	let label = formatMaskedYearLabel(bound.year);
	if (bound.precision === 'month') {
		label = bound.month === 'XX'
			? `${formatMaskedYearLabel(bound.year)} (unknown month)`
			: `${monthLabel(bound.month)} ${formatMaskedYearLabel(bound.year)}`;
	}

	if (bound.precision === 'day') {
		if (bound.month === 'XX' && bound.day === 'XX') {
			label = `${formatMaskedYearLabel(bound.year)} (unknown month and day)`;
		} else if (bound.month === 'XX') {
			label = `${formatMaskedYearLabel(bound.year)} (unknown month)`;
		} else if (bound.day === 'XX') {
			label = `${monthLabel(bound.month)} ${formatMaskedYearLabel(bound.year)} (unknown day)`;
		} else {
			label = `${monthLabel(bound.month)} ${Number(bound.day)}, ${formatMaskedYearLabel(bound.year)}`;
		}
	}

	return bound.qualifier ? `${label} (${QUALIFIER_LABELS[bound.qualifier] ?? bound.qualifier})` : label;
}

function formatBoundary(rawValue, position) {
	if (rawValue === '..') {
		return position === 'start' ? 'open start' : 'open end';
	}

	if (rawValue === '') {
		return position === 'start' ? 'unknown start' : 'unknown end';
	}

	const dateTime = parseExactDateTime(rawValue);
	return dateTime
		? `${formatKnownBound(dateTime.date)} ${dateTime.timeValue}`
		: formatKnownBound(parseKnownBound(rawValue)) || rawValue;
}

function isValidMonthValue(month) {
	return month === 'XX' || (isPaddedInteger(month) && Number(month) >= 1 && Number(month) <= 12);
}

function isValidDayValue(day) {
	return day === 'XX' || (isPaddedInteger(day) && Number(day) >= 1 && Number(day) <= 31);
}

export function canEdtfBoundHaveTime(bound) {
	return Boolean(
		bound &&
			bound.kind === 'known' &&
			bound.precision === 'day' &&
			bound.qualifier === '' &&
			bound.month &&
			bound.month !== 'XX' &&
			bound.day &&
			bound.day !== 'XX' &&
			isFullySpecifiedFourDigitYear(bound.year)
	);
}

function parseExactDateTime(value) {
	const match = value.match(EXACT_DATETIME);
	if (!match?.groups) {
		return null;
	}

	const bound = parseKnownBound(match.groups.date);
	if (!bound || !canEdtfBoundHaveTime(bound)) {
		return null;
	}

	return {
		date: bound,
		timeEnabled: true,
		timeValue: normalizeTime(match.groups.time)
	};
}

function normalizeCustomLevel1Endpoint(endpoint) {
	const match = endpoint.match(CUSTOM_LEVEL1_ENDPOINT);
	if (!match?.groups) {
		return null;
	}

	const { year, qualifier = '' } = match.groups;
	const month = match.groups.month?.toUpperCase() ?? '';
	const day = match.groups.day?.toUpperCase() ?? '';

	if (!month) {
		return `${year}${qualifier}`;
	}

	if (!isFullySpecifiedFourDigitYear(year)) {
		throw new Error('Month and day precisions require a fully specified year.');
	}

	if (!isValidMonthValue(month)) {
		throw new Error('Enter a valid month or XX for an unspecified month.');
	}

	if (!day) {
		return `${year}-${month}${qualifier}`;
	}

	if (month === 'XX' && day !== 'XX') {
		throw new Error('Unknown month requires the day to be XX as well.');
	}

	if (!isValidDayValue(day)) {
		throw new Error('Enter a valid day or XX for an unspecified day.');
	}

	return `${year}-${month}-${day}${qualifier}`;
}

function normalizeDateTime(value) {
	const match = toTrimmedString(value).match(EXACT_DATETIME);
	if (!match?.groups) {
		return null;
	}

	const bound = parseKnownBound(match.groups.date);
	if (!canEdtfBoundHaveTime(bound)) {
		throw new Error(EDTF_SINGLE_TIME_REASON);
	}

	return `${match.groups.date}T${normalizeTime(match.groups.time)}`;
}

function normalizeSingleEdtf(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return null;
	}

	const normalizedDateTime = normalizeDateTime(trimmed);
	if (normalizedDateTime) {
		return normalizedDateTime;
	}

	const customNormalized = normalizeCustomLevel1Endpoint(trimmed);
	if (customNormalized) {
		return customNormalized;
	}

	try {
		return edtf(trimmed, { level: 1 }).edtf;
	} catch {
		throw new Error(INVALID_VALUE_ERROR);
	}
}

function normalizeIntervalEndpoint(endpoint) {
	if (endpoint === '' || endpoint === '..') {
		return endpoint;
	}

	return normalizeCustomLevel1Endpoint(endpoint) ?? edtf(endpoint, { level: 1 }).edtf;
}

function emptyValidation(summary) {
	return createValidationResult({
		isValid: true,
		isEmpty: true,
		canonical: '',
		summary,
		error: ''
	});
}

function invalidValidation(error) {
	return createValidationResult({
		isValid: false,
		isEmpty: false,
		canonical: null,
		summary: '',
		error: error instanceof Error ? error.message : String(error)
	});
}

function parseIntervalBound(raw) {
	return raw === '..' ? { kind: 'open' } : raw === '' ? { kind: 'unknown' } : parseKnownBound(raw);
}

function parseCanonicalPeriod(canonical) {
	const [startRaw, endRaw] = splitInterval(canonical);
	const start = parseIntervalBound(startRaw);
	const end = parseIntervalBound(endRaw);
	return start && end ? { start, end } : null;
}

function parseCanonicalSingle(canonical) {
	const dateTime = parseExactDateTime(canonical);
	if (dateTime) {
		return dateTime;
	}

	const bound = parseKnownBound(canonical);
	return bound ? { date: bound, timeEnabled: false, timeValue: '00:00:00' } : null;
}

function formatCanonicalValue(canonical) {
	if (canonical.includes('/')) {
		const [startRaw, endRaw] = splitInterval(canonical);
		return `${formatBoundary(startRaw, 'start')} to ${formatBoundary(endRaw, 'end')}`;
	}

	const dateTime = parseExactDateTime(canonical);
	return dateTime ? `${formatKnownBound(dateTime.date)} ${dateTime.timeValue}` : formatKnownBound(parseKnownBound(canonical)) || canonical;
}

export function createEmptyEdtfIntervalModel() {
	return { start: createKnownBound(), end: createKnownBound() };
}

export function createEmptyEdtfSingleModel() {
	return { date: createKnownBound(), timeEnabled: false, timeValue: '00:00:00' };
}

export function normalizeEdtfInterval(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return null;
	}

	try {
		if (trimmed.includes('T')) {
			throw new Error(EDTF_INTERVAL_TIME_REASON);
		}

		const separatorIndex = trimmed.indexOf('/');
		if (separatorIndex === -1 || separatorIndex !== trimmed.lastIndexOf('/')) {
			throw new Error('invalid-interval');
		}

		const [startRaw, endRaw] = splitInterval(trimmed);
		return `${normalizeIntervalEndpoint(startRaw)}/${normalizeIntervalEndpoint(endRaw)}`;
	} catch (error) {
		if (error instanceof Error && error.message === EDTF_INTERVAL_TIME_REASON) {
			throw error;
		}

		throw new Error(INVALID_INTERVAL_ERROR);
	}
}

export function normalizeEdtfValue(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return null;
	}

	return trimmed.includes('/') ? normalizeEdtfInterval(trimmed) : normalizeSingleEdtf(trimmed);
}

export function validateEdtfValue(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return emptyValidation(EMPTY_VALUE_SUMMARY);
	}

	try {
		const canonical = normalizeEdtfValue(trimmed);
		return createValidationResult({
			isValid: true,
			isEmpty: false,
			canonical,
			summary: formatCanonicalValue(canonical),
			error: ''
		});
	} catch (error) {
		return invalidValidation(error);
	}
}

export function validateEdtfInterval(value) {
	const validation = validateEdtfValue(value);
	if (!validation.isValid || validation.isEmpty) {
		return validation.isEmpty ? { ...validation, summary: EMPTY_INTERVAL_SUMMARY } : validation;
	}

	if (!validation.canonical?.includes('/')) {
		return invalidValidation('Enter a valid level 1 EDTF interval.');
	}

	return { ...validation, summary: formatEdtfIntervalForDisplay(validation.canonical) };
}

export function parseEdtfIntervalToModel(value) {
	const parsed = parseEdtfValueToModel(value);
	return !parsed.supported || parsed.kind !== 'period'
		? { supported: false, canonical: parsed.canonical, model: createEmptyEdtfIntervalModel() }
		: { supported: true, canonical: parsed.canonical, model: parsed.models.period };
}

export function parseEdtfValueToModel(value) {
	const trimmed = toTrimmedString(value);
	const emptyModels = createEmptyModels();
	if (!trimmed) {
		return createParsedResult(true, 'period', '', emptyModels);
	}

	try {
		const canonical = normalizeEdtfValue(trimmed);
		if (canonical.includes('/')) {
			const period = parseCanonicalPeriod(canonical);
			return createParsedResult(Boolean(period), 'period', canonical, {
				period: period ?? emptyModels.period,
				single: emptyModels.single
			});
		}

		const single = parseCanonicalSingle(canonical);
		return createParsedResult(Boolean(single), 'single', canonical, {
			period: emptyModels.period,
			single: single ?? emptyModels.single
		});
	} catch {
		return createParsedResult(false, 'period', trimmed, emptyModels);
	}
}

export function buildEdtfIntervalFromModel(model, options = {}) {
	const start = serializeBound(model?.start, options.partial);
	const end = serializeBound(model?.end, options.partial);
	return start === null || end === null ? '' : `${start}/${end}`;
}

export function buildEdtfSingleFromModel(model, options = {}) {
	const date = serializeBound(model?.date, options.partial);
	if (date === null || !date) {
		return '';
	}

	if (!model?.timeEnabled) {
		return date;
	}

	if (!canEdtfBoundHaveTime(model.date)) {
		return options.partial ? date : '';
	}

	const time = toTrimmedString(model.timeValue);
	if (!time) {
		return options.partial ? `${date}T` : '';
	}

	if (!TIME_PART.test(time)) {
		return options.partial ? `${date}T${time}` : '';
	}

	return `${date}T${normalizeTime(time)}`;
}

export function formatEdtfValueForDisplay(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return '—';
	}

	try {
		return formatCanonicalValue(normalizeEdtfValue(trimmed));
	} catch {
		return trimmed;
	}
}

export function formatEdtfIntervalForDisplay(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return '—';
	}

	try {
		const canonical = normalizeEdtfInterval(trimmed);
		const [startRaw, endRaw] = splitInterval(canonical);
		return `${formatBoundary(startRaw, 'start')} to ${formatBoundary(endRaw, 'end')}`;
	} catch {
		return trimmed;
	}
}

// --- Comparable date bounds -------------------------------------------------
// Used to precompute sortable/filterable ISO date bounds for an EDTF value,
// so SQL can filter on `date_filter_start` / `date_filter_end` directly
// instead of parsing the EDTF string on every filter evaluation.

function isFourDigitYear(value) {
	return /^\d{4}$/.test(String(value ?? ''));
}

function boundPartToNumber(part, fallback) {
	if (!part || part === 'XX') {
		return fallback;
	}

	const parsed = Number.parseInt(String(part), 10);
	return Number.isFinite(parsed) ? parsed : fallback;
}

export function createComparableDate(bound, edge) {
	if (!bound || bound.kind !== 'known' || !isFourDigitYear(bound.year)) {
		return null;
	}

	const year = Number.parseInt(bound.year, 10);
	const isStart = edge === 'start';
	const monthFallback = isStart ? 1 : 12;
	const dayFallback = isStart ? 1 : 31;
	const month = boundPartToNumber(bound.month, monthFallback);
	const day = boundPartToNumber(bound.day, dayFallback);
	const date = new Date(Date.UTC(year, Math.max(0, month - 1), day));

	return Number.isFinite(date.getTime()) ? date : null;
}

export function toEventDateBounds(eventDateEdtf) {
	const parsed = parseEdtfValueToModel(eventDateEdtf);

	if (!parsed?.supported) {
		return { start: null, end: null };
	}

	if (parsed.kind === 'single') {
		const singleBound = parsed.models?.single?.date;
		return {
			start: createComparableDate(singleBound, 'start'),
			end: createComparableDate(singleBound, 'end')
		};
	}

	const period = parsed.models?.period;
	if (!period) {
		return { start: null, end: null };
	}

	return {
		start: createComparableDate(period.start, 'start'),
		end: createComparableDate(period.end, 'end')
	};
}

// Returns ISO date strings (YYYY-MM-DD) suitable for storage in the
// `date_filter_start` / `date_filter_end` text columns, or null if the
// EDTF value has no resolvable year-based bound.
export function toEventDateFilterColumns(eventDateEdtf) {
	const bounds = toEventDateBounds(eventDateEdtf);

	return {
		dateFilterStart: bounds.start ? bounds.start.toISOString().slice(0, 10) : null,
		dateFilterEnd: bounds.end ? bounds.end.toISOString().slice(0, 10) : null
	};
}

