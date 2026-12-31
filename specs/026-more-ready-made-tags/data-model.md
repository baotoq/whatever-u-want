# Data Model: 20 More Ready-Made Tags

No schema change. The migration `20261227171000_seed_more_tags` adds rows to `tags` ([feature 001](../001-places-management/data-model.md)),
and `20261231051800_seed_popular_tags` adds the 8 popular foods in the same way:

| Column | Value |
|---|---|
| `id` | random |
| `name` | the tag as in FR-001 |
| `name_key` | the same without capitals and accents; unique, so an existing tag wins |
| `created_at` | when the migration ran |

| Down | Deletes those of its tags that no place uses |
|---|---|
