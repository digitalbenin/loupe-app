import { schemePastel1, schemePastel2 } from 'd3-scale-chromatic';

export const EVENT_TYPE_OPTIONS = [
	{ title: 'Auction', value: 'auction' },
	{ title: 'Barter', value: 'barter' },
	{ title: 'Bequest', value: 'bequest' },
	{ title: 'Catalogued for auction', value: 'catalogued-for-auction' },
	{ title: 'Celebration', value: 'celebration' },
	{ title: 'Ceremony', value: 'ceremony' },
	{ title: 'Collected', value: 'collected' },
	{ title: 'Collection', value: 'collection' },
	{ title: 'Colonial exhibition', value: 'colonial-exhibition' },
	{ title: 'Commission', value: 'commission' },
	{ title: 'Confiscated', value: 'confiscated' },
	{ title: 'Damage', value: 'damage' },
	{ title: 'Destroyed', value: 'destroyed' },
	{ title: 'Donation', value: 'donation' },
	{ title: 'Endowment', value: 'endowment' },
	{ title: 'Exchange', value: 'exchange' },
	{ title: 'Exhibition', value: 'exhibition' },
	{ title: 'Fair', value: 'fair' },
	{ title: 'Field collected', value: 'field-collected' },
	{ title: 'Gift', value: 'gift' },
	{ title: 'Inheritance', value: 'inheritance' },
	{ title: 'Loan', value: 'loan' },
	{ title: 'Long-term loan', value: 'long-term-loan' },
	{ title: 'Looted', value: 'looted' },
	{ title: 'Lost', value: 'lost' },
	{ title: 'Masquerade', value: 'masquerade' },
	{ title: 'Production', value: 'production' },
	{ title: 'Promised gift', value: 'promised-gift' },
	{ title: 'Purchase', value: 'purchase' },
	{ title: 'Rental', value: 'rental' },
	{ title: 'Recovered', value: 'recovered' },
	{ title: 'Rehoused', value: 'rehoused' },
	{ title: 'Restitution', value: 'restitution' },
	{ title: 'Return of loan', value: 'return-of-loan' },
	{ title: 'Sacred use', value: 'sacred-use' },
	{ title: 'Sale', value: 'sale' },
	{ title: 'Sequestered', value: 'sequestered' },
	{ title: 'Stolen', value: 'stolen' },
	{ title: 'Transfer', value: 'transfer' },
	{ title: 'Unknown', value: 'unknown' }
];

export const EVENT_TYPE_VALUES = EVENT_TYPE_OPTIONS.map(({ value }) => value);

export const EVENT_TYPE_SELECT_ITEMS = EVENT_TYPE_OPTIONS.map(({ title, value }) => ({
	label: title,
	value
}));

export const EVENT_TYPE_LABELS = Object.fromEntries(
	EVENT_TYPE_OPTIONS.map(({ title, value }) => [value, title])
);

export const EVENT_TYPE_CATEGORY_VALUES = [
	'dispossession',
	'restitution',
	'non-monetary-transfer',
	'transaction',
	'circulation',
	'origin-use',
	'unknown'
];

const PASTEL_RED = schemePastel1[0];
const PASTEL_BLUE = schemePastel1[1];
const PASTEL_GREEN = schemePastel1[2];
const PASTEL_YELLOW = schemePastel1[5] ?? schemePastel2[5];
const PASTEL_ORANGE = schemePastel1[4];
const PASTEL_LAVENDER = schemePastel1[3];
const PASTEL_GREY = schemePastel1[8] ?? schemePastel2[7] ?? '#f2f2f2';

const EVENT_TYPE_CATEGORY_BY_VALUE = {
	looted: 'dispossession',
	'field-collected': 'dispossession',
	confiscated: 'dispossession',
	damage: 'dispossession',
	destroyed: 'dispossession',
	sequestered: 'dispossession',
	stolen: 'dispossession',
	restitution: 'restitution',
	recovered: 'restitution',
	inheritance: 'non-monetary-transfer',
	gift: 'non-monetary-transfer',
	donation: 'non-monetary-transfer',
	bequest: 'non-monetary-transfer',
	endowment: 'non-monetary-transfer',
	'promised-gift': 'non-monetary-transfer',
	purchase: 'transaction',
	sale: 'transaction',
	auction: 'transaction',
	commission: 'transaction',
	exchange: 'transaction',
	barter: 'transaction',
	'catalogued-for-auction': 'transaction',
	fair: 'transaction',
	loan: 'circulation',
	'long-term-loan': 'circulation',
	exhibition: 'circulation',
	collection: 'circulation',
	rehoused: 'circulation',
	transfer: 'circulation',
	collected: 'circulation',
	'colonial-exhibition': 'circulation',
	rental: 'circulation',
	'return-of-loan': 'circulation',
	unknown: 'unknown',
	lost: 'unknown',
	production: 'origin-use',
	'sacred-use': 'origin-use',
	ceremony: 'origin-use',
	celebration: 'origin-use',
	masquerade: 'origin-use'
};

export const EVENT_TYPE_CATEGORY_COLORS = {
	dispossession: PASTEL_RED,
	restitution: PASTEL_GREEN,
	'non-monetary-transfer': PASTEL_LAVENDER,
	transaction: PASTEL_ORANGE,
	circulation: PASTEL_YELLOW,
	'origin-use': PASTEL_BLUE,
	unknown: PASTEL_GREY
};

export function getEventTypeCategory(type) {
	const normalizedType = String(type ?? '').trim().toLowerCase();

	if (!normalizedType) {
		return 'unknown';
	}

	if (EVENT_TYPE_CATEGORY_BY_VALUE[normalizedType]) {
		return EVENT_TYPE_CATEGORY_BY_VALUE[normalizedType];
	}

	if (
		normalizedType.includes('loot')
		|| normalizedType.includes('confisc')
		|| normalizedType.includes('sequest')
		|| normalizedType.includes('stol')
		|| normalizedType.includes('damage')
		|| normalizedType.includes('destroy')
	) {
		return 'dispossession';
	}

	if (normalizedType.includes('restitut') || normalizedType.includes('recover')) {
		return 'restitution';
	}

	if (
		normalizedType.includes('inherit')
		|| normalizedType.includes('gift')
		|| normalizedType.includes('donat')
		|| normalizedType.includes('bequest')
		|| normalizedType.includes('endow')
	) {
		return 'non-monetary-transfer';
	}

	if (
		normalizedType.includes('auction')
		|| normalizedType.includes('purchase')
		|| normalizedType.includes('sale')
		|| normalizedType.includes('commission')
		|| normalizedType.includes('exchange')
		|| normalizedType.includes('barter')
		|| normalizedType.includes('fair')
	) {
		return 'transaction';
	}

	if (
		normalizedType.includes('loan')
		|| normalizedType.includes('exhibit')
		|| normalizedType.includes('collection')
		|| normalizedType.includes('collect')
		|| normalizedType.includes('rehous')
		|| normalizedType.includes('transfer')
		|| normalizedType.includes('rental')
	) {
		return 'circulation';
	}

	if (
		normalizedType.includes('production')
		|| normalizedType.includes('sacred')
		|| normalizedType.includes('ceremon')
		|| normalizedType.includes('celebr')
		|| normalizedType.includes('masquer')
	) {
		return 'origin-use';
	}

	return 'unknown';
}

export function getEventTypeColor(type) {
	return EVENT_TYPE_CATEGORY_COLORS[getEventTypeCategory(type)] ?? EVENT_TYPE_CATEGORY_COLORS.unknown;
}
