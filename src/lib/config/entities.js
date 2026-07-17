import { EVENT_TYPE_LABELS, EVENT_TYPE_SELECT_ITEMS } from '$lib/config/event-types.js';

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
		description: 'The cultural items you are researching and documenting across institutions.',
		headerBgClass: 'bg-purple-100',
		headerTextClass: 'text-purple-500',
		hasMedia: true,
		projectScoped: true,
		titleField: 'title',
		createTitle: 'Create Object',
		listColumns: ['title', 'linkedEventsCount', 'inventoryNumber', 'updatedAt'],
		listColumnLabels: {
			linkedEventsCount: 'Linked provenance events'
		},
		sectionLabels: {
			basic: 'Basic info',
			custom: 'Custom fields',
			media: 'Media'
		},
		fields: [
			{ name: 'title', label: 'Title', type: 'text', required: true, section: 'basic' },
			{ name: 'inventoryNumber', label: 'Inventory Number', type: 'text', section: 'basic' },
			{
				name: 'ownerId',
				label: 'Owner',
				type: 'entity-select',
				entity: 'actors',
				placeholder: 'Select owner...',
				clearLabel: 'No owner',
				section: 'basic'
			},
			{ name: 'link', label: 'Link', type: 'text', inputType: 'url', validation: 'url', section: 'basic' },
			{
				name: 'metadata',
				label: 'Custom Data',
				type: 'json',
				keyLabel: 'Key',
				valueLabel: 'Value',
				section: 'custom'
			},
			{ name: 'media', label: 'Media', type: 'files', section: 'media' }
		],
		detailFields: [
			'title',
			'inventoryNumber',
			'ownerId',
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
		description: 'People, institutions, and organizations involved in provenance events.',
		headerBgClass: 'bg-blue-100',
		headerTextClass: 'text-blue-500',
		hasMedia: false,
		projectScoped: true,
		titleField: 'name',
		createTitle: 'Create Actor',
		listColumns: ['name', 'linkedEventsCount', 'viafId', 'wikidataId', 'updatedAt'],
		listColumnLabels: {
			linkedEventsCount: 'Linked provenance events'
		},
		fields: [
			{ name: 'name', label: 'Name', type: 'text', required: true },
			{ name: 'description', label: 'Description', type: 'textarea' },
			{ name: 'viafId', label: 'VIAF ID', type: 'text' },
			{ name: 'wikidataId', label: 'Wikidata ID', type: 'text' },
			{
				name: 'links',
				label: 'Links',
				type: 'url-list',
				placeholder: 'https://example.org/profile'
			}
		],
		detailFields: ['name', 'description', 'viafId', 'wikidataId', 'links', 'createdAt', 'updatedAt']
	},
	events: {
		key: 'events',
		label: 'Events',
		singular: 'Event',
		icon: 'calendar-event',
		description: 'Provenance events tracking the movement and custody of cultural objects.',
		headerBgClass: 'bg-pink-100',
		headerTextClass: 'text-pink-500',
		hasMedia: false,
		projectScoped: true,
		titleField: 'title',
		createTitle: 'Create Event',
		listColumns: [
			'title',
			'linkedObjectsCount',
			'type',
			'dateEdtf',
			'locationStart',
			'locationEnd',
			'updatedAt'
		],
		listColumnLabels: {
			linkedObjectsCount: 'Objects'
		},
		fields: [
			{ name: 'title', label: 'Title', type: 'text', required: false, preserveEmpty: true },
			{
				name: 'type',
				label: 'Type',
				type: 'select',
				options: EVENT_TYPE_SELECT_ITEMS,
				placeholder: 'Select event type...'
			},
			{ name: 'dateEdtf', label: 'EDTF Date', type: 'edtf-interval' },
			{ name: 'locationStart', label: 'Start Location', type: 'text' },
			{ name: 'locationEnd', label: 'End Location', type: 'text' },
			{ name: 'description', label: 'Description', type: 'textarea' },
			{ name: 'notes', label: 'Notes', type: 'textarea' },
			{ name: 'price', label: 'Price', type: 'text' },
			{ name: 'currency', label: 'Currency', type: 'text' }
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
			'createdAt',
			'updatedAt'
		]
	},
	references: {
		key: 'references',
		label: 'References',
		singular: 'Reference',
		icon: 'journal-richtext',
		description: 'Sources and publications cited in your provenance research.',
		headerBgClass: 'bg-orange-100',
		headerTextClass: 'text-orange-500',
		hasMedia: true,
		projectScoped: true,
		titleField: 'title',
		createTitle: 'Create Reference',
		listColumns: ['title', 'link', 'updatedAt'],
		fields: [
			{ name: 'title', label: 'Title', type: 'text', required: true },
			{ name: 'link', label: 'Link', type: 'text', inputType: 'url', validation: 'url' },
			{ name: 'description', label: 'Description', type: 'textarea' },
			{ name: 'media', label: 'Media', type: 'files', accept: 'image/*,application/pdf,.pdf' }
		],
		detailFields: ['title', 'link', 'description', 'media', 'createdAt', 'updatedAt']
	}
};

export const ENTITY_ORDER = ['projects', 'objects', 'actors', 'events', 'references'];

export function getEntityConfig(entity) {
	return ENTITY_CONFIG[entity] ?? null;
}

export function isValidEntity(entity) {
	return Boolean(getEntityConfig(entity));
}

export function getScopedEntities() {
	return ENTITY_ORDER.filter((entity) => ENTITY_CONFIG[entity].projectScoped);
}

export function getFieldOptionLabel(entity, fieldName, value) {
	if (entity === 'events' && fieldName === 'type') {
		return EVENT_TYPE_LABELS[value] ?? value;
	}

	const field = ENTITY_CONFIG[entity]?.fields.find((entry) => entry.name === fieldName);
	const option = field?.options?.find((entry) => entry.value === value);
	return option?.label ?? option?.title ?? value;
}
