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
