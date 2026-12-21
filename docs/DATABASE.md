# IronCalc database and backup model

[Architecture](ARCHITECTURE.md) · [Training types](../src/domain/model.ts) · [Nutrition types](../src/nutrition/model.ts) · [Restore tests](../tests/nutrition-backup.test.ts)

## Physical schema

[database.ts](../src/storage/database.ts) opens IndexedDB database `ironcalc-offline` at version **1**. It has one object store, `user`, with the explicit string key `log`. The persisted value is `{ revision: number, data: Library }`. A fresh read starts at revision 0 with `empty()`. Reading an older record overlays its top-level fields onto fresh defaults.

| Storage | Key or scope | Contents and lifetime |
| --- | --- | --- |
| IndexedDB | `user` → `log` | Local settings, workouts and nutrition. A write replaces one snapshot atomically. |
| localStorage | `ic-timer` | Duration, seconds remaining and nullable end timestamp. [Timer state](../src/timer/RestTimer.tsx) stays on the device. |
| Cache Storage | `ironcalc:` + registration scope + version | Replaceable web assets. Clearing these is distinct from deleting history. |
| Zustand | Current running instance | Loaded data, revision, pending and error state, page, panel, preview and filters. |

## Logical ER diagram

These are nested objects and references inside one value. The lines describe ownership or origin, with no SQL foreign keys. A food copied into a portion survives a later edit to the saved food.

```mermaid
erDiagram
    direction LR
    LIBRARY ||--|| SETTINGS : has
    LIBRARY ||--o{ SESSION : stores
    SESSION ||--|{ SLOT : contains
    SLOT ||--o{ SET_ENTRY : records
    LIBRARY ||--o{ MANUAL : stores
    MANUAL ||--|| SET_ENTRY : records
    LIBRARY ||--|| NUTRITION : contains
    NUTRITION ||--o{ DIARY_ENTRY : logs
    DIARY_ENTRY ||--|| FOOD_SNAPSHOT : embeds
    NUTRITION ||--o{ RECIPE : saves
    NUTRITION ||--o{ BATCH : saves
    RECIPE |o..o{ BATCH : produces
    NUTRITION ||--o{ PLAN : imports
    PLAN ||--o{ PLANNED_ITEM : contains
    NUTRITION ||--o{ WEIGHT : records
    NUTRITION ||--o{ TARGET : versions
    NUTRITION ||--o{ REVIEW : stores
```

## Logical table schemas

The table names below refer to object fields. An ID identifies an entity within the log. A date is a calendar string in `YYYY-MM-DD` format. A load stores a number and its original `kg` or `lb` unit. A question mark denotes an optional field.

### Training

| Field or entity | Fields that matter | Constraint or use |
| --- | --- | --- |
| `settings` | unit, dark, weight, bar, mute, awake | Strength weight is a nullable load. It has a separate restore choice. |
| `sessions[]` | id, date, config, slots, finished, warmup, bodyweight | A null finish means active. Hold a second distinct active workout during a merge. |
| `slots[]` | id, lift, sets, target, rest, rpe, working, log | Lift includes id, name, muscle, pattern, mode and role. The log holds one nullable position per prescribed set. |
| `log[i]` | id, load, reps, right?, rpe, note, excluded, stamp | A null position means unlogged. Replacing one position preserves the identity of an edit. |
| `manual[]` | id, date, lift, entry | Manual record input outside a workout. Deletion remembers the manual row ID. |
| `custom[]` and `deleted[]` | Lift objects and removed IDs respectively | Keep removed items distinguishable from new incoming records. |

Records and tonnage are computed from saved entries. Exclusion changes record eligibility without removing volume. [Record scoring](../src/domain/records.ts) groups weighted estimates by lift and rep records by lift plus normalized load. The first eligible result is the baseline.

### Nutrition

| Field under `nutrition` | Key fields | Constraint or use |
| --- | --- | --- |
| `foods[]` | id, name, basis, unit, values, gaps?, measures, source, barcode? | Kcal, protein, carbs and fat are numbers or null. Zero is known. A sum can be partial and still carry a gap. |
| `recipes[]` | id, name, ingredients, yield, unit, measures?, tags? | Ingredient portions embed a food and an amount. Yield is in grams or servings. |
| `batches[]` | Recipe fields plus date and template | Snapshot of an actual cook. Retains the template ID. Later edits leave past yields intact. |
| `entries[]` | id, date, meal, food, amount, plan? | Eaten portions. The meal slot is Breakfast, Lunch, Dinner or Snack. |
| `plans[]` | id, name, items, checked | Planned items have their own ID, portion, date, meal, skip flag and optional recipe. A plan alone does not count as intake. |
| `weights[]` | id, date, kg | [weigh](../src/nutrition/storage.ts) replaces an existing day and retains its ID. |
| `confirmed[]` | Unique dates | A day counts only with entries, complete nutrients and confirmation. |
| `targets[]` | id, date, stamp, mode, goal, values, profile?, diet, avoid, archived?, archivedThrough? | Resolve the target effective on the date. Active choices take precedence over archived history. |
| `checks[]` | id, date, end, decision, before, after, weight?, archived? | Imported decisions are historical. They do not grant approval. |
| `deleted[]` | Removed IDs | Distinct from workout deletion markers. |

## Indexes, concurrency and access

There are **no secondary IndexedDB indexes**. The only persistent lookup is `get('log')`. Filters, maps and date sorts run in memory. An index on a nested field of the single snapshot would still return that snapshot. Profile before splitting the store.

A writer reads the current revision and checks it inside the same transaction as `put`. Two tabs starting at revision 7 cannot both commit revision 8. After one succeeds, the other must reload. A restore also checks that its preview revision still matches the open app.

**Row-level security (RLS).** There are no database accounts, SQL grants or row policies in this implementation. [IndexedDB follows the origin boundary](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API). Anyone using the same unlocked profile may see its local history.

If a future sync project adopts Supabase, follow its [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security). Enable RLS on exposed tables, grant only required operations and check ownership against the authenticated identity. Check both the existing owner and the proposed owner on updates. Use two test users and an anonymous client to verify that only the owner can read, insert, update or delete private records, including deletion markers.

## Backup versions and merge behavior

**IndexedDB version 1 and backup version 2 are independent.** [encode and decode](../src/backup/format.ts) use an envelope with `app`, `version`, `exportedAt` and `data`. Version 1 backups contain training only. The decoder adds empty nutrition so merging preserves the receiving diary. Version 2 validates nutrition too.

1. Decode into a candidate and compare it with the device log. [merge](../src/backup/merge.ts) skips identical records, keeps the local version of an ID conflict by default and holds a second active session. A selected workout replacement includes its PR exclusions.
2. Different IDs can represent lookalikes. Similar workouts default to keeping both. Similar food portions default to skipping the incoming copy. [Nutrition merge](../src/backup/nutrition.ts) tracks affected dates and archives incoming decisions.
3. Show the before and after week counts. If Tuesday was one of five qualifying days and its meal changes, the count falls to four pending reconfirmation. An intact new date can retain its confirmation. General preferences and strength weight are independent choices.
4. After confirmation, [restore](../src/storage/restore.ts) checks the preview revision, validates the candidate again and commits once. Cancel discards the candidate.

## Migration checklist

For a future physical schema change, agree on the data shape first. Keep fixtures for an empty database, a populated previous release and an interrupted upgrade. Increment the IndexedDB version only for the required store or index change. Use the upgrade transaction, close old connections on version change and verify a failed upgrade preserves the prior data.

For a backup format change, version the decoder separately. Test both legacy formats, an unsupported version, duplicate IDs, a restored excluded record and a changed confirmed date. Compare the reopened result with the pre-migration fixture. Preserve a compatible export before rollout. A code rollback alone cannot reverse an incompatible data change.
