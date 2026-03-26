import edtf from 'edtf';

export const EDTF_INTERVAL_OPTIONS = {
	level: 1,
	types: ['Interval']
};

export const EDTF_INTERVAL_TIME_REASON = 'Time of day is excluded for EDTF intervals at level 1.';
export const EDTF_SINGLE_TIME_REASON = 'Time is available only for exact single dates with day precision.';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const QUALIFIER_LABELS = {
	'?': 'uncertain',
	'~': 'approximate',
	'%': 'uncertain and approximate'
};

const CUSTOM_LEVEL1_ENDPOINT =
	/^(?<year>Y-?\d{5,}|-?\d{4}|-?\d{3}X|-?\d{2}XX)(?:-(?<month>\d{2}|XX)(?:-(?<day>\d{2}|XX))?)?(?<qualifier>[?~%])?$/;

const EXACT_DATETIME = /^(?<date>-?\d{4}-\d{2}-\d{2})T(?<time>\d{2}:\d{2}(?::\d{2})?)$/;

function toTrimmedString(value) {
	return typeof value === 'string' ? value.trim() : '';
}

function splitInterval(value) {
	const slashIndex = value.indexOf('/');
	if (slashIndex === -1) {
		return [value, ''];
	}

	return [value.slice(0, slashIndex), value.slice(slashIndex + 1)];
}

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

function createKnownBound() {
	return {
		kind: 'known',
		precision: 'day',
		year: '',
		month: '01',
		day: '01',
		qualifier: ''
	};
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

	if (bound.precision === 'month' || bound.precision === 'day') {
		const monthValue = toTrimmedString(bound.month).toUpperCase();
		const month = monthValue === 'XX' ? 'XX' : monthValue.padStart(2, '0');
		if (!month || month === '00') {
			return partial ? `${result}-` : null;
		}
		result += `-${month}`;
	}

	if (bound.precision === 'day') {
		const dayValue = toTrimmedString(bound.day).toUpperCase();
		const day = dayValue === 'XX' ? 'XX' : dayValue.padStart(2, '0');
		if (!day || day === '00') {
			return partial ? `${result}-` : null;
		}
		result += `-${day}`;
	}

	return `${result}${bound.qualifier ?? ''}`;
}

function formatKnownBound(bound) {
	if (!bound) {
		return '';
	}

	let label = bound.year;

	if (bound.precision === 'month') {
		if (bound.month === 'XX') {
			label = `${bound.year} (unknown month)`;
		} else {
			const monthIndex = Number(bound.month) - 1;
			label = `${MONTH_LABELS[monthIndex] ?? bound.month} ${bound.year}`;
		}
	}

	if (bound.precision === 'day') {
		if (bound.month === 'XX' && bound.day === 'XX') {
			label = `${bound.year} (unknown month and day)`;
		} else if (bound.month === 'XX') {
			label = `${bound.year} (unknown month)`;
		} else if (bound.day === 'XX') {
			const monthIndex = Number(bound.month) - 1;
			label = `${MONTH_LABELS[monthIndex] ?? bound.month} ${bound.year} (unknown day)`;
		} else {
			const monthIndex = Number(bound.month) - 1;
			label = `${MONTH_LABELS[monthIndex] ?? bound.month} ${Number(bound.day)}, ${bound.year}`;
		}
	}

	if (bound.qualifier) {
		label += ` (${QUALIFIER_LABELS[bound.qualifier] ?? bound.qualifier})`;
	}

	return label;
}

function formatBoundary(rawValue, position) {
	if (rawValue === '..') {
		return position === 'start' ? 'open start' : 'open end';
	}

	if (rawValue === '') {
		return position === 'start' ? 'unknown start' : 'unknown end';
	}

	const dateTime = parseExactDateTime(rawValue);
	if (dateTime) {
		return `${formatKnownBound(dateTime.date)} ${dateTime.timeValue}`;
	}

	return formatKnownBound(parseKnownBound(rawValue)) || rawValue;
}

function isPaddedInteger(value) {
	return /^\d{2}$/.test(value);
}

function isValidMonthValue(month) {
	if (month === 'XX') {
		return true;
	}

	if (!isPaddedInteger(month)) {
		return false;
	}

	const numericMonth = Number(month);
	return numericMonth >= 1 && numericMonth <= 12;
}

function isValidDayValue(day) {
	if (day === 'XX') {
		return true;
	}

	if (!isPaddedInteger(day)) {
		return false;
	}

	const numericDay = Number(day);
	return numericDay >= 1 && numericDay <= 31;
}

function isFullySpecifiedFourDigitYear(year) {
	return /^-?\d{4}$/.test(year);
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
		timeValue: match.groups.time.length === 5 ? `${match.groups.time}:00` : match.groups.time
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
	const trimmed = toTrimmedString(value);
	const match = trimmed.match(EXACT_DATETIME);
	if (!match?.groups) {
		return null;
	}

	const bound = parseKnownBound(match.groups.date);
	if (!canEdtfBoundHaveTime(bound)) {
		throw new Error(EDTF_SINGLE_TIME_REASON);
	}

	const time = match.groups.time;
	const normalizedTime = time.length === 5 ? `${time}:00` : time;
	return `${match.groups.date}T${normalizedTime}`;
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
		throw new Error(
			'Enter a valid level 0 or level 1 EDTF value like 1985, 1985-04-12, 1985-04-12T23:20:30, 201X, 1985-04-XX, or 1985-04-12?.'
		);
	}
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

export function createEmptyEdtfIntervalModel() {
	return {
		start: createKnownBound(),
		end: createKnownBound()
	};
}

export function createEmptyEdtfSingleModel() {
	return {
		date: createKnownBound(),
		timeEnabled: false,
		timeValue: '00:00:00'
	};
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
		const normalizeEndpoint = (endpoint) => {
			if (endpoint === '' || endpoint === '..') {
				return endpoint;
			}

			const customNormalized = normalizeCustomLevel1Endpoint(endpoint);
			if (customNormalized) {
				return customNormalized;
			}

			return edtf(endpoint, { level: 1 }).edtf;
		};

		const start = normalizeEndpoint(startRaw);
		const end = normalizeEndpoint(endRaw);

		return `${start}/${end}`;
	} catch (error) {
		if (error instanceof Error && error.message === EDTF_INTERVAL_TIME_REASON) {
			throw error;
		}

		throw new Error(
			'Enter a valid level 1 EDTF interval like 1985/1986, 1985-04/.., /1985-04, 201X/2020, or 1985-XX-XX/1986.'
		);
	}
}

export function normalizeEdtfValue(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return null;
	}

	if (trimmed.includes('/')) {
		return normalizeEdtfInterval(trimmed);
	}

	return normalizeSingleEdtf(trimmed);
}

export function validateEdtfValue(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return {
			isValid: true,
			isEmpty: true,
			canonical: '',
			summary: 'No EDTF value set',
			error: ''
		};
	}

	try {
		const canonical = normalizeEdtfValue(trimmed);
		return {
			isValid: true,
			isEmpty: false,
			canonical,
			summary: formatEdtfValueForDisplay(canonical),
			error: ''
		};
	} catch (error) {
		return {
			isValid: false,
			isEmpty: false,
			canonical: null,
			summary: '',
			error: error instanceof Error ? error.message : String(error)
		};
	}
}

export function validateEdtfInterval(value) {
	const validation = validateEdtfValue(value);
	if (!validation.isValid || validation.isEmpty) {
		return {
			...validation,
			summary: validation.isEmpty ? 'No EDTF period set' : validation.summary
		};
	}

	if (!validation.canonical?.includes('/')) {
		return {
			isValid: false,
			isEmpty: false,
			canonical: null,
			summary: '',
			error: 'Enter a valid level 1 EDTF interval.'
		};
	}

	return {
		...validation,
		summary: formatEdtfIntervalForDisplay(validation.canonical)
	};
}

export function parseEdtfIntervalToModel(value) {
	const parsed = parseEdtfValueToModel(value);
	if (!parsed.supported || parsed.kind !== 'period') {
		return {
			supported: false,
			canonical: parsed.canonical,
			model: createEmptyEdtfIntervalModel()
		};
	}

	return {
		supported: true,
		canonical: parsed.canonical,
		model: parsed.models.period
	};
}

export function parseEdtfValueToModel(value) {
	const trimmed = toTrimmedString(value);
	const emptyPeriod = createEmptyEdtfIntervalModel();
	const emptySingle = createEmptyEdtfSingleModel();

	if (!trimmed) {
		return {
			supported: true,
			kind: 'period',
			canonical: '',
			models: {
				period: emptyPeriod,
				single: emptySingle
			}
		};
	}

	try {
		const canonical = normalizeEdtfValue(trimmed);

		if (canonical.includes('/')) {
			const [startRaw, endRaw] = splitInterval(canonical);
			const start =
				startRaw === '..'
					? { kind: 'open' }
					: startRaw === ''
						? { kind: 'unknown' }
						: parseKnownBound(startRaw);
			const end =
				endRaw === '..'
					? { kind: 'open' }
					: endRaw === ''
						? { kind: 'unknown' }
						: parseKnownBound(endRaw);

			if (!start || !end) {
				return {
					supported: false,
					kind: 'period',
					canonical,
					models: {
						period: emptyPeriod,
						single: emptySingle
					}
				};
			}

			return {
				supported: true,
				kind: 'period',
				canonical,
				models: {
					period: { start, end },
					single: emptySingle
				}
			};
		}

		const dateTime = parseExactDateTime(canonical);
		if (dateTime) {
			return {
				supported: true,
				kind: 'single',
				canonical,
				models: {
					period: emptyPeriod,
					single: dateTime
				}
			};
		}

		const bound = parseKnownBound(canonical);
		if (!bound) {
			return {
				supported: false,
				kind: 'single',
				canonical,
				models: {
					period: emptyPeriod,
					single: emptySingle
				}
			};
		}

		return {
			supported: true,
			kind: 'single',
			canonical,
			models: {
				period: emptyPeriod,
				single: {
					date: bound,
					timeEnabled: false,
					timeValue: '00:00:00'
				}
			}
		};
	} catch {
		return {
			supported: false,
			kind: 'period',
			canonical: trimmed,
			models: {
				period: emptyPeriod,
				single: emptySingle
			}
		};
	}
}

export function buildEdtfIntervalFromModel(model, options = {}) {
	const start = serializeBound(model?.start, options.partial);
	const end = serializeBound(model?.end, options.partial);

	if (start === null || end === null) {
		return '';
	}

	return `${start}/${end}`;
}

export function buildEdtfSingleFromModel(model, options = {}) {
	const date = serializeBound(model?.date, options.partial);
	if (date === null || !date) {
		return '';
	}

	if (model?.timeEnabled) {
		const bound = model.date;
		if (!canEdtfBoundHaveTime(bound)) {
			return options.partial ? date : '';
		}

		const normalizedTime = toTrimmedString(model.timeValue);
		if (!normalizedTime) {
			return options.partial ? `${date}T` : '';
		}

		const match = normalizedTime.match(/^\d{2}:\d{2}(?::\d{2})?$/);
		if (!match) {
			return options.partial ? `${date}T${normalizedTime}` : '';
		}

		return `${date}T${normalizedTime.length === 5 ? `${normalizedTime}:00` : normalizedTime}`;
	}

	return date;
}

export function formatEdtfValueForDisplay(value) {
	const trimmed = toTrimmedString(value);
	if (!trimmed) {
		return '—';
	}

	try {
		const canonical = normalizeEdtfValue(trimmed);
		if (canonical.includes('/')) {
			const [startRaw, endRaw] = splitInterval(canonical);
			return `${formatBoundary(startRaw, 'start')} to ${formatBoundary(endRaw, 'end')}`;
		}

		const dateTime = parseExactDateTime(canonical);
		if (dateTime) {
			return `${formatKnownBound(dateTime.date)} ${dateTime.timeValue}`;
		}

		return formatKnownBound(parseKnownBound(canonical)) || canonical;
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