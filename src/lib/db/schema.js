import { index, integer, jsonb, pgEnum, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import { EVENT_TYPE_VALUES } from '$lib/config/event-types.js';

export const eventTypeEnum = pgEnum('event_type', EVENT_TYPE_VALUES);

export const projects = pgTable('projects', {
	id: uuid('id').primaryKey(),
	title: text('title').notNull(),
	description: text('description'),
	createdAt: text('created_at').notNull(),
	updatedAt: text('updated_at').notNull()
});

export const actors = pgTable(
	'actors',
	{
		id: uuid('id').primaryKey(),
		projectId: uuid('project_id')
			.notNull()
			.references(() => projects.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description'),
		viafId: text('viaf_id'),
		wikidataId: text('wikidata_id'),
		links: jsonb('links'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		index('actors_project_id_name_idx').on(table.projectId, table.name),
		index('actors_project_id_updated_at_idx').on(table.projectId, table.updatedAt)
	]
);

export const objects = pgTable(
	'objects',
	{
		id: uuid('id').primaryKey(),
		projectId: uuid('project_id')
			.notNull()
			.references(() => projects.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		inventoryNumber: text('inventory_number'),
		ownerId: uuid('owner_id').references(() => actors.id, { onDelete: 'set null' }),
		link: text('link'),
		metadata: jsonb('metadata'),
		media: jsonb('media'),
		importMedia: jsonb('import_media'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		index('objects_project_id_title_idx').on(table.projectId, table.title),
		index('objects_project_id_owner_id_idx').on(table.projectId, table.ownerId),
		index('objects_project_id_updated_at_idx').on(table.projectId, table.updatedAt)
	]
);

export const events = pgTable(
	'events',
	{
		id: uuid('id').primaryKey(),
		projectId: uuid('project_id')
			.notNull()
			.references(() => projects.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		type: eventTypeEnum('type').notNull(),
		dateEdtf: text('date_edtf'),
		dateFilterStart: text('date_filter_start'),
		dateFilterEnd: text('date_filter_end'),
		locationStart: text('location_start'),
		locationEnd: text('location_end'),
		description: text('description'),
		notes: text('notes'),
		price: text('price'),
		currency: text('currency'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		index('events_project_id_title_idx').on(table.projectId, table.title),
		index('events_project_id_type_idx').on(table.projectId, table.type),
		index('events_project_id_updated_at_idx').on(table.projectId, table.updatedAt),
		index('events_project_id_date_filter_idx').on(
			table.projectId,
			table.dateFilterStart,
			table.dateFilterEnd
		)
	]
);

export const references = pgTable(
	'references',
	{
		id: uuid('id').primaryKey(),
		projectId: uuid('project_id')
			.notNull()
			.references(() => projects.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		link: text('link'),
		description: text('description'),
		media: jsonb('media'),
		importMedia: jsonb('import_media'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		index('references_project_id_title_idx').on(table.projectId, table.title),
		index('references_project_id_updated_at_idx').on(table.projectId, table.updatedAt)
	]
);

export const objectEvents = pgTable(
	'object_events',
	{
		id: uuid('id').primaryKey(),
		projectId: uuid('project_id')
			.notNull()
			.references(() => projects.id, { onDelete: 'cascade' }),
		objectId: uuid('object_id')
			.notNull()
			.references(() => objects.id, { onDelete: 'cascade' }),
		eventId: uuid('event_id')
			.notNull()
			.references(() => events.id, { onDelete: 'cascade' }),
		sourceActorIds: jsonb('source_actor_ids'),
		targetActorIds: jsonb('target_actor_ids'),
		intermediateActorIds: jsonb('intermediate_actor_ids'),
		referenceIds: jsonb('reference_ids'),
		sortOrder: integer('sort_order').notNull().default(0),
		notes: text('notes'),
		createdAt: text('created_at').notNull(),
		updatedAt: text('updated_at').notNull()
	},
	(table) => [
		index('object_events_project_id_updated_at_idx').on(table.projectId, table.updatedAt),
		index('object_events_project_id_object_id_sort_order_idx').on(
			table.projectId,
			table.objectId,
			table.sortOrder
		),
		index('object_events_project_id_event_id_idx').on(table.projectId, table.eventId)
	]
);

export const schema = {
	projects,
	objects,
	actors,
	events,
	references,
	objectEvents
};
