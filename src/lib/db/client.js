import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

import { EVENT_TYPE_VALUES } from '$lib/config/event-types.js';
import { toEventDateFilterColumns } from '$lib/utils/edtf.js';

import { schema } from './schema.js';

const BACKFILL_BATCH_SIZE = 50;

const DATABASE_URL = 'idb://db-provenance-tool';

let clientPromise;
let dbPromise;

const eventTypeValueListSql = EVENT_TYPE_VALUES.map((value) => `'${value}'`).join(', ');
const createEventTypeSql = `CREATE TYPE event_type AS ENUM (${eventTypeValueListSql});`;
const createObjectEventsTableSql = `
CREATE TABLE IF NOT EXISTS object_events (
	id uuid PRIMARY KEY,
	project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
	object_id uuid NOT NULL REFERENCES objects(id) ON DELETE CASCADE,
	event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
	source_actor_ids jsonb,
	target_actor_ids jsonb,
	intermediate_actor_ids jsonb,
	reference_ids jsonb,
	sort_order integer NOT NULL DEFAULT 0,
	notes text,
	created_at text NOT NULL,
	updated_at text NOT NULL
);
`;

const createIndexesSql = `
CREATE INDEX IF NOT EXISTS actors_project_id_name_idx ON actors (project_id, name);
CREATE INDEX IF NOT EXISTS actors_project_id_updated_at_idx ON actors (project_id, updated_at);

CREATE INDEX IF NOT EXISTS objects_project_id_title_idx ON objects (project_id, title);
CREATE INDEX IF NOT EXISTS objects_project_id_owner_id_idx ON objects (project_id, owner_id);
CREATE INDEX IF NOT EXISTS objects_project_id_updated_at_idx ON objects (project_id, updated_at);

CREATE INDEX IF NOT EXISTS events_project_id_title_idx ON events (project_id, title);
CREATE INDEX IF NOT EXISTS events_project_id_type_idx ON events (project_id, type);
CREATE INDEX IF NOT EXISTS events_project_id_updated_at_idx ON events (project_id, updated_at);
CREATE INDEX IF NOT EXISTS events_project_id_date_filter_idx ON events (project_id, date_filter_start, date_filter_end);

CREATE INDEX IF NOT EXISTS references_project_id_title_idx ON "references" (project_id, title);
CREATE INDEX IF NOT EXISTS references_project_id_updated_at_idx ON "references" (project_id, updated_at);

CREATE INDEX IF NOT EXISTS object_events_project_id_updated_at_idx ON object_events (project_id, updated_at);
CREATE INDEX IF NOT EXISTS object_events_project_id_object_id_sort_order_idx ON object_events (project_id, object_id, sort_order);
CREATE INDEX IF NOT EXISTS object_events_project_id_event_id_idx ON object_events (project_id, event_id);
`;

const bootstrapSql = `
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  description text,
  created_at text NOT NULL,
  updated_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS actors (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  viaf_id text,
  wikidata_id text,
  links jsonb,
  created_at text NOT NULL,
  updated_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS objects (
	id uuid PRIMARY KEY,
	project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
	title text NOT NULL,
	inventory_number text,
	owner_id uuid REFERENCES actors(id) ON DELETE SET NULL,
	link text,
	metadata jsonb,
	media jsonb,
	import_media jsonb,
	created_at text NOT NULL,
	updated_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  type event_type NOT NULL,
  date_edtf text,
  location_start text,
  location_end text,
  description text,
  notes text,
  price text,
  currency text,
  created_at text NOT NULL,
  updated_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS "references" (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  link text,
  description text,
  media jsonb,
	import_media jsonb,
  created_at text NOT NULL,
  updated_at text NOT NULL
);
`;

const resetSql = `
DROP TABLE IF EXISTS object_events CASCADE;
DROP TABLE IF EXISTS "references" CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS actors CASCADE;
DROP TABLE IF EXISTS objects CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TYPE IF EXISTS event_type CASCADE;
`;

async function createClient() {
	const client = new PGlite(DATABASE_URL);

	try {
		await client.exec(createEventTypeSql);
	} catch (e) {
		// Ignore if enum already exists
	}

	await client.exec(bootstrapSql);
	await client.exec(createObjectEventsTableSql);

	try {
		const objectEventColumnsResult = await client.query(`
			SELECT column_name
			FROM information_schema.columns
			WHERE table_name = 'object_events';
		`);
		const objectEventColumns = new Set(
			(objectEventColumnsResult.rows ?? []).map((row) => row.column_name)
		);

		if (!objectEventColumns.has('object_id') || objectEventColumns.has('object_ids')) {
			await client.exec('DROP TABLE IF EXISTS object_events CASCADE;');
			await client.exec(createObjectEventsTableSql);
		}
	} catch (e) {
		// Ignore schema inspection failures and rely on the normal query path to surface errors
	}

	// Apply migrations if necessary
	try {
		await client.exec('ALTER TABLE objects RENAME COLUMN images TO media;');
	} catch (e) {
		// Ignore if column doesn't exist or already renamed
	}

	try {
		await client.exec('ALTER TABLE "references" RENAME COLUMN images TO media;');
	} catch (e) {
		// Ignore if column doesn't exist or already renamed
	}

	try {
		await client.exec('ALTER TABLE objects ADD COLUMN import_media jsonb;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec('ALTER TABLE "references" ADD COLUMN import_media jsonb;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec(
			'ALTER TABLE objects ADD COLUMN owner_id uuid REFERENCES actors(id) ON DELETE SET NULL;'
		);
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec(`
	      UPDATE actors
	      SET links = COALESCE(
	        (
	          SELECT jsonb_agg(value ORDER BY key)
	          FROM jsonb_each_text(links)
	        ),
	        '[]'::jsonb
	      )
	      WHERE links IS NOT NULL AND jsonb_typeof(links) = 'object';
	    `);
	} catch (e) {
		// Ignore if links is already stored as an array or the table does not exist yet
	}

	try {
		await client.exec('ALTER TABLE object_events ADD COLUMN reference_ids jsonb;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec('ALTER TABLE object_events ADD COLUMN source_actor_ids jsonb;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec('ALTER TABLE object_events ADD COLUMN target_actor_ids jsonb;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec('ALTER TABLE object_events ADD COLUMN intermediate_actor_ids jsonb;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec('ALTER TABLE object_events ADD COLUMN sort_order integer NOT NULL DEFAULT 0;');
		await client.exec(`
			WITH ordered_links AS (
				SELECT
					id,
					ROW_NUMBER() OVER (PARTITION BY object_id ORDER BY created_at, id) - 1 AS sort_order
				FROM object_events
			)
			UPDATE object_events
			SET sort_order = ordered_links.sort_order
			FROM ordered_links
			WHERE object_events.id = ordered_links.id;
		`);
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec(`
	      UPDATE object_events
	      SET intermediate_actor_ids = actor_ids
	      WHERE intermediate_actor_ids IS NULL AND actor_ids IS NOT NULL;
    `);
	} catch (e) {
		// Ignore if legacy actor_ids column doesn't exist
	}

	try {
		await client.exec(`
	      UPDATE object_events
	      SET intermediate_actor_ids = jsonb_build_array(actor_id)
	      WHERE intermediate_actor_ids IS NULL AND actor_id IS NOT NULL;
	    `);
	} catch (e) {
		// Ignore if legacy actor_id column doesn't exist
	}

	try {
		await client.exec(`
	      UPDATE object_events
	      SET source_actor_ids = '[]'::jsonb
	      WHERE source_actor_ids IS NULL;
	    `);
	} catch (e) {
		// Ignore if the new column does not exist yet
	}

	try {
		await client.exec(`
	      UPDATE object_events
	      SET target_actor_ids = '[]'::jsonb
	      WHERE target_actor_ids IS NULL;
	    `);
	} catch (e) {
		// Ignore if the new column does not exist yet
	}

	try {
		await client.exec(`
	      UPDATE object_events
	      SET intermediate_actor_ids = '[]'::jsonb
	      WHERE intermediate_actor_ids IS NULL;
	    `);
	} catch (e) {
		// Ignore if the new column does not exist yet
	}

	try {
		await client.exec(`
      UPDATE object_events
      SET reference_ids = CASE
        WHEN reference_id IS NOT NULL THEN jsonb_build_array(reference_id)
        ELSE '[]'::jsonb
      END
      WHERE reference_ids IS NULL;
    `);
	} catch (e) {
		// Ignore if legacy reference_id column doesn't exist
	}

	try {
		await client.exec(`
      UPDATE events
      SET type = 'unknown'
      WHERE type IS NULL OR type NOT IN (${eventTypeValueListSql});
    `);
	} catch (e) {
		// Ignore if events table does not exist yet
	}

	try {
		await client.exec(`
      ALTER TABLE events
      ALTER COLUMN type TYPE event_type
      USING type::event_type;
    `);
	} catch (e) {
		// Ignore if the column already uses the enum type
	}

	try {
		await client.exec(`ALTER TABLE events ALTER COLUMN type SET NOT NULL;`);
	} catch (e) {
		// Ignore if the column is already not null
	}

	try {
		await client.exec('ALTER TABLE events ADD COLUMN date_filter_start text;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		await client.exec('ALTER TABLE events ADD COLUMN date_filter_end text;');
	} catch (e) {
		// Ignore if column already exists
	}

	try {
		const staleEventsResult = await client.query(`
			SELECT id, date_edtf FROM events
			WHERE date_edtf IS NOT NULL AND date_filter_start IS NULL;
		`);

		const staleRows = staleEventsResult.rows ?? [];

		if (staleRows.length > 0) {
			// Bulk-update in batches to avoid hundreds of individual round-trips.
			// Construct a single UPDATE ... FROM (VALUES ...) for each batch.
			for (let i = 0; i < staleRows.length; i += BACKFILL_BATCH_SIZE) {
				const batch = staleRows.slice(i, i + BACKFILL_BATCH_SIZE);
				const valueClauses = [];
				const params = [];
				let paramIndex = 1;

				for (const row of batch) {
					const { dateFilterStart, dateFilterEnd } = toEventDateFilterColumns(row.date_edtf);
					valueClauses.push(`($${paramIndex}::uuid, $${paramIndex + 1}::text, $${paramIndex + 2}::text)`);
					params.push(row.id, dateFilterStart, dateFilterEnd);
					paramIndex += 3;
				}

				await client.query(`
					UPDATE events AS e SET
						date_filter_start = updates.date_filter_start,
						date_filter_end = updates.date_filter_end
					FROM (VALUES ${valueClauses.join(', ')})
						AS updates(id, date_filter_start, date_filter_end)
					WHERE e.id = updates.id;
				`, params);
			}
		}
	} catch (e) {
		// Ignore if events table/columns are not ready yet
	}

	await client.exec(createIndexesSql);

	return client;
}

export async function getClient() {
	if (!clientPromise) {
		clientPromise = createClient();
	}

	return clientPromise;
}

export async function getDb() {
	if (!dbPromise) {
		dbPromise = getClient().then((client) => drizzle({ client, schema }));
	}

	return dbPromise;
}

export async function resetDatabase() {
	const client = new PGlite(DATABASE_URL);

	try {
		await client.exec(resetSql);
		await client.exec(createEventTypeSql);
		await client.exec(bootstrapSql);
		await client.exec(createObjectEventsTableSql);
		await client.exec(createIndexesSql);
	} finally {
		if (typeof client.close === 'function') {
			await client.close();
		}

		clientPromise = undefined;
		dbPromise = undefined;
	}
}
