export const PROJECT_HOME_SEARCH_FIELD_GROUPS = [
	{
		label: null,
		options: [{ value: 'all', label: 'All fields' }]
	},
	{
		label: 'Object fields',
		options: [
			{ value: 'objects.title', label: 'Title' },
			{ value: 'objects.inventoryNumber', label: 'Inventory Number' },
			{ value: 'objects.link', label: 'Link' },
			{ value: 'objects.metadata', label: 'Custom Data' }
		]
	},
	{
		label: 'Event fields',
		options: [
			{ value: 'events.title', label: 'Title' },
			{ value: 'events.description', label: 'Description' },
			{ value: 'events.notes', label: 'Notes' },
			{ value: 'events.price', label: 'Price' },
			{ value: 'events.currency', label: 'Currency' },
			{ value: 'events.locationStart', label: 'Start Location' },
			{ value: 'events.locationEnd', label: 'End Location' }
		]
	}
];

export const PROJECT_HOME_SEARCH_FIELD_DEFINITIONS = Object.fromEntries(
	PROJECT_HOME_SEARCH_FIELD_GROUPS.flatMap((group) =>
		group.options.map((option) => [
			option.value,
			{
				value: option.value,
				label: option.label,
				scope: option.value === 'all' ? 'all' : option.value.startsWith('objects.') ? 'objects' : 'events',
				field: option.value === 'all' ? null : option.value.split('.')[1]
			}
		])
	)
);
