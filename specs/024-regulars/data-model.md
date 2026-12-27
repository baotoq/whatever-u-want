# Data Model: Regulars

## `places`

| Column | Type | Rules |
|---|---|---|
| `regular` | boolean, not null, default `false` | Set only through `SetRegular` and `SetStatus` |

`regular` with status `want_to_try` does not occur. With `blacklisted` it is kept and has no effect.

## Changes of state

| From | Tap | Status | `regular` |
|---|---|---|---|
| any but rejected | "Quán quen" | `been_there` | true |
| regular | "Đã đi" | `been_there` | false |
| regular or visited | "Muốn thử" | `want_to_try` | false |
| visited or regular | "Đã ăn rồi" in the picker | `been_there` | unchanged |
| any | reject | `blacklisted` | unchanged |
| rejected | restore | as before | unchanged |

## Migrations

| File | What it does |
|---|---|
| `20261227134527_add_regular` | Adds the column |
| `20261227183500_regulars_are_visited` | Regulars that were `want_to_try` become `been_there`, also in the open `blacklist_entries.previous_status`. Cannot be undone |
