import { jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';

export const projects = pgTable('projects', {
	id: uuid('id').primaryKey(),
	title: text('title').notNull(),
	description: text('description'),
	createdAt: text('created_at').notNull(),
	updatedAt: text('updated_at').notNull()
});

export const objects = pgTable('objects', {
	id: uuid('id').primaryKey(),
	projectId: uuid('project_id')
		.notNull()
		.references(() => projects.id, { onDelete: 'cascade' }),
	title: text('title').notNull(),
	inventoryNumber: text('inventory_number'),
	link: text('link'),
	metadata: jsonb('metadata'),
	media: jsonb('media'),
	createdAt: text('created_at').notNull(),
	updatedAt: text('updated_at').notNull()
});

export const actors = pgTable('actors', {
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
});

export const events = pgTable('events', {
	id: uuid('id').primaryKey(),
	projectId: uuid('project_id')
		.notNull()
		.references(() => projects.id, { onDelete: 'cascade' }),
	title: text('title').notNull(),
	type: text('type'),
	dateEdtf: text('date_edtf'),
	locationStart: text('location_start'),
	locationEnd: text('location_end'),
	description: text('description'),
	notes: text('notes'),
	price: text('price'),
	currency: text('currency'),
	amount: text('amount'),
	createdAt: text('created_at').notNull(),
	updatedAt: text('updated_at').notNull()
});

export const references = pgTable('references', {
	id: uuid('id').primaryKey(),
	projectId: uuid('project_id')
		.notNull()
		.references(() => projects.id, { onDelete: 'cascade' }),
	title: text('title').notNull(),
	link: text('link'),
	description: text('description'),
	media: jsonb('media'),
	createdAt: text('created_at').notNull(),
	updatedAt: text('updated_at').notNull()
});

export const objectEvents = pgTable('object_events', {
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
	actorId: uuid('actor_id').references(() => actors.id, { onDelete: 'set null' }),
	referenceId: uuid('reference_id').references(() => references.id, {
		onDelete: 'set null'
	}),
	notes: text('notes'),
	createdAt: text('created_at').notNull(),
	updatedAt: text('updated_at').notNull()
});

export const schema = {
	projects,
	objects,
	actors,
	events,
	references,
	objectEvents
};
