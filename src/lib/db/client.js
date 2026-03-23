import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

import { schema } from './schema.js';

const DATABASE_URL = 'idb://db-provenance-tool';

let clientPromise;
let dbPromise;

const bootstrapSql = `
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  description text,
  created_at text NOT NULL,
  updated_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS objects (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  inventory_number text,
  link text,
  metadata jsonb,
  media jsonb,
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

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text,
  date_edtf text,
  location_start text,
  location_end text,
  description text,
  notes text,
  price text,
  currency text,
  amount text,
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
  created_at text NOT NULL,
  updated_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS object_events (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  object_id uuid NOT NULL REFERENCES objects(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES actors(id) ON DELETE SET NULL,
  reference_id uuid REFERENCES "references"(id) ON DELETE SET NULL,
  notes text,
  created_at text NOT NULL,
  updated_at text NOT NULL
);
`;

async function createClient() {
	const client = new PGlite(DATABASE_URL);
	await client.exec(bootstrapSql);
	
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
