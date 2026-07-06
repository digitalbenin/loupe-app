# Codebase Enhancement Plan

Analysis of `src/` for simplification and code reduction opportunities.
Open source project — each change should make the code easier for new contributors to understand.

---

## 1. Deduplicate normalization utilities (4+ copies of same function)

The pattern "normalize array to unique trimmed strings" appears in many places:

| Location                                                       | Function                                          |
| -------------------------------------------------------------- | ------------------------------------------------- |
| `components/project-home/ProjectObjectsFilterBar.svelte`       | `normalizeArrayValues`                            |
| `components/project-home/ProjectFilterMultiSelectModal.svelte` | `normalizeArrayValues`                            |
| `db/queries.js`                                                | `normalizeStringArray`                            |
| `utils/payload.js`                                             | `normalizeIdArray`                                |
| `db/queries.js`                                                | `normalizeIdList` (duplicates `normalizeIdArray`) |

**Fix**: Extract into `lib/utils/array.js` as `normalizeStringArray`, re-export from there.

- **~80 lines saved**

---

## 2. Co-locate URL list normalization

- `lib/utils/payload.js` — `normalizeUrlListValue` (for DB writes, returns plain array)
- `lib/utils/form-utils.js` — `urlListValueToEntries` (for form editing, returns `{id, value}[]`)

**Fix**: Have one delegate to the other, or extract shared parsing.

---

## 3. Consolidate `getEnrichedObjectEventRows` and `getProjectHomeData`

Both functions in `db/queries.js` do the same 5-table fetch, map building, and `enrichRelationRow` call.
`getProjectHomeData` just adds a `toOptions()` step.

**Status: ✅ Done (as part of step 4)** — `getProjectHomeData` was dead code, removed entirely (~45 lines).

---

## 4. Remove old JS-based filtering path

Two parallel systems exist:

| Old (JS in-memory)                     | New (SQL)                           |
| -------------------------------------- | ----------------------------------- |
| `buildProjectObjectsWithEvents`        | `queryProjectObjectsWithEventsPage` |
| ~~`listProjectObjectsWithEventsPage`~~ | (removed)                           |
| `getProjectObjectFilterFacets`         | `queryProjectObjectFilterFacets`    |

**Status: ✅ Complete**

- Removed `getProjectHomeData`, `listProjectObjectsWithEventsPage` (dead code)
- Moved text search into SQL via `buildTextSearchColumnConditions` helper (ILIKE)
- `queryProjectObjectsWithEventsPage` now applies text search in SQL CTE/count/main query — no more JS post-filter
- `queryProjectObjectFilterFacets` respects text search in `buildBaseConditions`
- Extracted `enrichObjectsWithEvents` shared helper
- Added non-paginated `queryProjectObjectsWithEvents` for export
- Export page + service swapped to new SQL path
- All deprecated functions removed: `buildProjectObjectsWithEvents`, `listProjectObjectsWithEvents`, `getProjectObjectFilterFacets` (old), plus 10+ dead JS helper functions
- Build verified with `pnpm build`

---

## 5. Standardize error handling across write paths

`lib/entities/entity-lifecycle.js` explicitly bypasses `lib/api/` wrappers:

```
// bypassing the api/ wrappers, since queries functions already throw
// on failure and return data directly.
import { createRecord, ... } from '$lib/db/queries.js';
```

But `lib/api/*.js` wraps everything in `wrapDbCall` returning `{data, count, error}`.
This inconsistency will confuse contributors.

**Fix**: Pick one pattern — either always wrap or never wrap.

---

## 6. Consolidate migration code in `db/client.js`

~200 lines of try/catch per column:

```js
try {
	await client.exec('ALTER TABLE x ADD COLUMN y;');
} catch (e) {}
try {
	await client.exec('ALTER TABLE x ADD COLUMN z;');
} catch (e) {}
// ... 15+ times
```

**Fix**: Use a `schema_version` table + versioned migrations, or a helper:

```js
async function ensureColumn(client, table, column, type) {
	try {
		await client.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type};`);
	} catch (e) {}
}
```

- **~100 lines saved**

---

## 7. Split large functions in `db/queries.js`

- `queryProjectObjectsWithEventsPage`: ~400 lines doing 6 distinct jobs
- `queryProjectObjectFilterFacets`: ~200 lines

Extract enrichment helpers (shared with old path) and split into coordinator + sub-functions.

---

## 8. Reduce verbosity in `lib/config/event-sentences.js`

`ACTOR_TEMPLATES_BY_TYPE` repeats the same template pattern 30+ times:

```js
donation: [{key:'source', prefix:', from ', ...}, ...]  // identical to gift, bequest, inheritance, etc.
gift:     [{key:'source', prefix:', from ', ...}, ...]
bequest:  [{key:'source', prefix:', from ', ...}, ...]
```

**Fix**: Default template + overrides:

```js
const DEFAULT_TEMPLATE = [
	{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
	{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
	{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
];
```

- **~150 lines saved**

---

## 9. Remove potentially dead code

- `lib/utils/timeline.js` — `mapEDTF` and `getDateFromDateTime` appear unused (EDTF handling lives in `edtf.js`)

---

## Summary

| #         | Change                                                        | Est. lines saved | Complexity |
| --------- | ------------------------------------------------------------- | ---------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1         | Deduplicate normalize utilities                               | ~80              | Easy       |
| 2         | Co-locate URL list utils                                      | ~20              | Easy       |
| 3         | Consolidate `getEnrichedObjectEventRows`/`getProjectHomeData` | ~40              | Easy       |
| 4         | Remove old JS filtering path                                  | ~300             | Medium     | 🟡 Partially done — removed `getProjectHomeData` + `listProjectObjectsWithEventsPage` (dead code); deprecated remaining functions used by export page |
| 5         | Standardize error handling                                    | ~30              | Medium     |
| 6         | Consolidate migrations                                        | ~100             | Medium     |
| 7         | Split large functions                                         | ~0 (readability) | Medium     |
| 8         | event-sentences template defaults                             | ~150             | Easy       |
| 9         | Remove dead code                                              | ~60              | Easy       |
| **Total** |                                                               | **~780**         |            |
