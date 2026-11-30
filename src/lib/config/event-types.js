export const EVENT_TYPE_OPTIONS = [
	{ title: 'Auction', value: 'auction', category: 'change' },
	{ title: 'Barter', value: 'barter', category: 'change' },
	{ title: 'Bequest', value: 'bequest', category: 'change' },
	{ title: 'Catalogued for auction', value: 'catalogued-for-auction', category: 'display' },
	{ title: 'Celebration', value: 'celebration', category: 'display' },
	{ title: 'Ceremony', value: 'ceremony', category: 'display' },
	{ title: 'Collected', value: 'collected', category: 'change' },
	{ title: 'Collection', value: 'collection', category: 'display' },
	{ title: 'Colonial exhibition', value: 'colonial-exhibition', category: 'display' },
	{ title: 'Commission', value: 'commission', category: 'production' },
	{ title: 'Confiscation', value: 'confiscated', category: 'loss' },
	{ title: 'Damage', value: 'damage', category: 'loss' },
	{ title: 'Deaccession', value: 'deaccessioned', category: 'change' },
	{ title: 'Destruction', value: 'destroyed', category: 'loss' },
	{ title: 'Donation', value: 'donation', category: 'change' },
	{ title: 'Endowment', value: 'endowment', category: 'change' },
	{ title: 'Exchange', value: 'exchange', category: 'change' },
	{ title: 'Exhibition', value: 'exhibition', category: 'display' },
	{ title: 'Fair', value: 'fair', category: 'display' },
	{ title: 'Field collection', value: 'field-collected', category: 'change' },
	{ title: 'Gift', value: 'gift', category: 'change' },
	{ title: 'Inheritance', value: 'inheritance', category: 'change' },
	{ title: 'Loan', value: 'loan', category: 'display' },
	{ title: 'Long-term loan', value: 'long-term-loan', category: 'display' },
	{ title: 'Loot', value: 'looted', category: 'loss' },
	{ title: 'Loss', value: 'lost', category: 'loss' },
	{ title: 'Masquerade', value: 'masquerade', category: 'display' },
	{ title: 'Production', value: 'production', category: 'production' },
	{ title: 'Promise of gift', value: 'promised-gift', category: 'display' },
	{ title: 'Purchase', value: 'purchase', category: 'change' },
	{ title: 'Rental', value: 'rental', category: 'display' },
	{ title: 'Recovery', value: 'recovered', category: 'change' },
	{ title: 'Rehousing', value: 'rehoused', category: 'display' },
	{ title: 'Restitution', value: 'restitution', category: 'restitution' },
	{ title: 'Return of loan', value: 'return-of-loan', category: 'display' },
	{ title: 'Sacred use', value: 'sacred-use', category: 'display' },
	{ title: 'Sale', value: 'sale', category: 'change' },
	{ title: 'Sequester', value: 'sequestered', category: 'display' },
	{ title: 'Theft', value: 'stolen', category: 'loss' },
	{ title: 'Transfer', value: 'transfer', category: 'display' },
	{ title: 'Unknown', value: 'unknown', category: 'unknown' }
];

export const LEGACY_EVENT_TYPE_LABELS = {
	Confiscated: 'confiscated',
	Destroyed: 'destroyed',
	'Field collected': 'field-collected',
	Looted: 'looted',
	Lost: 'lost',
	'Promised gift': 'promised-gift',
	Recovered: 'recovered',
	Rehoused: 'rehoused',
	Sequestered: 'sequestered',
	Stolen: 'stolen'
};

export const EVENT_TYPE_VALUES = EVENT_TYPE_OPTIONS.map(({ value }) => value);

export const EVENT_TYPE_SELECT_ITEMS = EVENT_TYPE_OPTIONS.map(({ title, value }) => ({
	label: title,
	value
}));

export const EVENT_TYPE_LABELS = Object.fromEntries(
	EVENT_TYPE_OPTIONS.map(({ title, value }) => [value, title])
);

export const EVENT_TYPE_CATEGORY_VALUES = [
	'change',
	'display',
	'production',
	'loss',
	'restitution',
	'unknown'
];

const EVENT_TYPE_CATEGORY_BY_VALUE = new Map(
	EVENT_TYPE_OPTIONS.map(({ value, category }) => [value, category])
);

export const EVENT_TYPE_CATEGORY_COLORS = {
	change: '#6a5e73',
	display: '#dcbfa3',
	production: '#a88a8d',
	loss: '#af2f2e',
	restitution: '#85ad96',
	unknown: '#80807d'
};

export const EVENT_TYPE_CATEGORY_ICONS = {
	change: 'currency-dollar',
	display: 'card-image',
	production: 'shop',
	loss: 'x-octagon',
	restitution: 'arrow-clockwise',
	unknown: 'question-diamond'
};

export function getEventTypeCategory(type) {
	const value = String(type ?? '')
		.trim()
		.toLowerCase();
	return EVENT_TYPE_CATEGORY_BY_VALUE.get(value) ?? 'unknown';
}

export function getEventTypeColor(type) {
	return EVENT_TYPE_CATEGORY_COLORS[getEventTypeCategory(type)];
}

export function getEventTypeIcon(type) {
	return EVENT_TYPE_CATEGORY_ICONS[getEventTypeCategory(type)];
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
