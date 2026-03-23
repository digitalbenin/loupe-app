export const ENTITY_CONFIG = {
	projects: {
		key: 'projects',
		label: 'Projects',
		singular: 'Project',
		icon: 'folder2-open',
		projectScoped: false,
		titleField: 'title',
		createTitle: 'Create Project',
		listColumns: ['title', 'description', 'updatedAt'],
		fields: [
			{ name: 'title', label: 'Title', type: 'text', required: true },
			{ name: 'description', label: 'Description', type: 'textarea' }
		],
		detailFields: ['title', 'description', 'createdAt', 'updatedAt']
	},
	objects: {
		key: 'objects',
		label: 'Objects',
		singular: 'Object',
		icon: 'box-seam',
		projectScoped: true,
		titleField: 'title',
		createTitle: 'Create Object',
		listColumns: ['title', 'inventoryNumber', 'link', 'updatedAt'],
		fields: [
			{ name: 'title', label: 'Title', type: 'text', required: true },
			{ name: 'inventoryNumber', label: 'Inventory Number', type: 'text' },
			{ name: 'link', label: 'Link', type: 'text' },
			{
				name: 'metadata',
				label: 'Custom Data',
				type: 'json',
				keyLabel: 'Key',
				valueLabel: 'Value'
			},
			{ name: 'media', label: 'Media', type: 'files' }
		],
		detailFields: [
			'title',
			'inventoryNumber',
			'link',
			'metadata',
			'media',
			'createdAt',
			'updatedAt'
		]
	},
	actors: {
		key: 'actors',
		label: 'Actors',
		singular: 'Actor',
		icon: 'people',
		projectScoped: true,
		titleField: 'name',
		createTitle: 'Create Actor',
		listColumns: ['name', 'viafId', 'wikidataId', 'updatedAt'],
		fields: [
			{ name: 'name', label: 'Name', type: 'text', required: true },
			{ name: 'description', label: 'Description', type: 'textarea' },
			{ name: 'viafId', label: 'VIAF ID', type: 'text' },
			{ name: 'wikidataId', label: 'Wikidata ID', type: 'text' },
			{
				name: 'links',
				label: 'Links',
				type: 'json',
				keyLabel: 'Label',
				valueLabel: 'URL',
				valueType: 'url'
			}
		],
		detailFields: ['name', 'description', 'viafId', 'wikidataId', 'links', 'createdAt', 'updatedAt']
	},
	events: {
		key: 'events',
		label: 'Events',
		singular: 'Event',
		icon: 'calendar-event',
		projectScoped: true,
		titleField: 'title',
		createTitle: 'Create Event',
		listColumns: ['title', 'type', 'dateEdtf', 'locationStart', 'updatedAt'],
		fields: [
			{ name: 'title', label: 'Title', type: 'text', required: true },
			{ name: 'type', label: 'Type', type: 'text' },
			{ name: 'dateEdtf', label: 'EDTF Date', type: 'text' },
			{ name: 'locationStart', label: 'Start Location', type: 'text' },
			{ name: 'locationEnd', label: 'End Location', type: 'text' },
			{ name: 'description', label: 'Description', type: 'textarea' },
			{ name: 'notes', label: 'Notes', type: 'textarea' },
			{ name: 'price', label: 'Price', type: 'text' },
			{ name: 'currency', label: 'Currency', type: 'text' },
			{ name: 'amount', label: 'Amount', type: 'text' }
		],
		detailFields: [
			'title',
			'type',
			'dateEdtf',
			'locationStart',
			'locationEnd',
			'description',
			'notes',
			'price',
			'currency',
			'amount',
			'createdAt',
			'updatedAt'
		]
	},
	references: {
		key: 'references',
		label: 'References',
		singular: 'Reference',
		icon: 'journal-richtext',
		projectScoped: true,
		titleField: 'title',
		createTitle: 'Create Reference',
		listColumns: ['title', 'link', 'updatedAt'],
		fields: [
			{ name: 'title', label: 'Title', type: 'text', required: true },
			{ name: 'link', label: 'Link', type: 'text' },
			{ name: 'description', label: 'Description', type: 'textarea' },
			{ name: 'media', label: 'Media', type: 'files' }
		],
		detailFields: ['title', 'link', 'description', 'media', 'createdAt', 'updatedAt']
	},
	'object-events': {
		key: 'object-events',
		label: 'Object Events',
		singular: 'Object Event',
		icon: 'diagram-3',
		projectScoped: true,
		titleField: 'id',
		createTitle: 'Create Object Event',
		listColumns: ['objectId', 'eventId', 'actorId', 'referenceId', 'updatedAt'],
		fields: [
			{
				name: 'objectId',
				label: 'Object',
				type: 'entity-select',
				entity: 'objects',
				required: true
			},
			{ name: 'eventId', label: 'Event', type: 'entity-select', entity: 'events', required: true },
			{ name: 'actorId', label: 'Actor', type: 'entity-select', entity: 'actors' },
			{ name: 'referenceId', label: 'Reference', type: 'entity-select', entity: 'references' },
			{ name: 'notes', label: 'Notes', type: 'textarea' }
		],
		detailFields: [
			'objectId',
			'eventId',
			'actorId',
			'referenceId',
			'notes',
			'createdAt',
			'updatedAt'
		]
	}
};

export const ENTITY_ORDER = [
	'projects',
	'objects',
	'actors',
	'events',
	'references',
	'object-events'
];

export function getEntityConfig(entity) {
	return ENTITY_CONFIG[entity] ?? null;
}

export function isValidEntity(entity) {
	return Boolean(getEntityConfig(entity));
}

export function getScopedEntities() {
	return ENTITY_ORDER.filter((entity) => ENTITY_CONFIG[entity].projectScoped);
}
