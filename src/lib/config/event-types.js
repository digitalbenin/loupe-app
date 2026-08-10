import { schemePastel1, schemePastel2, schemeCategory10 } from 'd3-scale-chromatic';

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
	'Change of Ownership',
	'Custody and Use',
	'Exhibition and Cultural Context',
	'Loss, Theft, and Dispossession',
	'Production and Local Context',
	'Restitution and Status Changes',
	'unknown'
];

const PASTEL_RED = schemeCategory10[0];
const PASTEL_BLUE = schemeCategory10[1];
const PASTEL_GREEN = schemeCategory10[2];
const PASTEL_YELLOW = schemeCategory10[3]
const PASTEL_ORANGE = schemeCategory10[4];
const PASTEL_LAVENDER = schemeCategory10[5];
const PASTEL_GREY = schemeCategory10[7]

const EVENT_TYPE_CATEGORY_BY_VALUE = {
	looted: 'Loss, Theft, and Dispossession',
	'field-collected': 'Loss, Theft, and Dispossession',
	confiscated: 'Loss, Theft, and Dispossession',
	damage: 'Loss, Theft, and Dispossession',
	destroyed: 'Loss, Theft, and Dispossession',
	sequestered: 'Loss, Theft, and Dispossession',
	stolen: 'Loss, Theft, and Dispossession',
	restitution: 'Restitution and Status Changes',
	recovered: 'Restitution and Status Changes',
	inheritance: 'Change of Ownership',
	gift: 'Change of Ownership',
	donation: 'Change of Ownership',
	bequest: 'Change of Ownership',
	endowment: 'Change of Ownership',
	'promised-gift': 'Change of Ownership',
	purchase: 'Change of Ownership',
	sale: 'Change of Ownership',
	auction: 'Change of Ownership',
	commission: 'Change of Ownership',
	exchange: 'Change of Ownership',
	barter: 'Change of Ownership',
	'catalogued-for-auction': 'Change of Ownership',
	fair: 'Change of Ownership',
	loan: 'Custody and Use',
	'long-term-loan': 'Custody and Use',
	exhibition: 'Exhibition and Cultural Context',
	collection: 'Exhibition and Cultural Context',
	rehoused: 'Custody and Use',
	transfer: 'Custody and Use',
	collected: 'Exhibition and Cultural Context',
	'colonial-exhibition': 'Exhibition and Cultural Context',
	rental: 'Custody and Use',
	'return-of-loan': 'Custody and Use',
	unknown: 'unknown',
	lost: 'Loss, Theft, and Dispossession',
	production: 'Production and Local Context',
	'sacred-use': 'Production and Local Context',
	ceremony: 'Production and Local Context',
	celebration: 'Production and Local Context',
	masquerade: 'Production and Local Context'
};

export const EVENT_TYPE_CATEGORY_COLORS = {
	'Change of Ownership': PASTEL_RED,
	'Custody and Use': PASTEL_GREEN,
	'Exhibition and Cultural Context': PASTEL_LAVENDER,
	'Loss, Theft, and Dispossession': PASTEL_ORANGE,
	'Production and Local Context': PASTEL_YELLOW,
	'Restitution and Status Changes': PASTEL_BLUE,
	unknown: PASTEL_GREY
};

export const EVENT_TYPE_CATEGORY_ICONS = {
	'Change of Ownership': 'currency-dollar',
	'Custody and Use': 'person-bounding-box',
	'Exhibition and Cultural Context': 'card-image',
	'Loss, Theft, and Dispossession': 'x-octagon',
	'Production and Local Context': 'shop',
	'Restitution and Status Changes': 'arrow-clockwise',
	unknown: 'question-diamond'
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

export function getEventTypeIcon(type) {
	return EVENT_TYPE_CATEGORY_ICONS[EVENT_TYPE_CATEGORY_BY_VALUE[type]]
}

function hexToRgb(hex) {
	const normalized = String(hex ?? '').replace('#', '');
	if (normalized.length !== 6) return null;
	const value = Number.parseInt(normalized, 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}


export function getEventTypeBadgeStyle(type) {
	const color = getEventTypeColor(type);
	const rgb = hexToRgb(color);
	if (!rgb) return `color: ${color}; background-color: #f2f2f2;`;
	const lighter = rgb.map((channel) => Math.round(channel + (255 - channel) * 0.82));
	return `color: ${color}; background-color: rgb(${lighter.join(', ')});`;
}
