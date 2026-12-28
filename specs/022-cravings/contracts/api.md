# API: What Are You Craving?

`POST /api/picker/suggest` ([feature 002](../../002-meal-picker/contracts/api.md)) takes one more optional field:

```json
{ "craving": "soup", "filters": {}, "exclude": [] }
```

| `craving` | Result |
|---|---|
| missing or empty | as before |
| one of the twelve in [data-model.md](../data-model.md) | drawn only from places that fit; `poolSize` and `remaining` count only those |
| anything else | `422` on `craving`: `invalid` |

When nothing fits: `200` with `"place": null, "poolSize": 0`.

The page: `/pick?craving=<name>`, plus the filters of the picker as in the address of the list. An unknown name opens the ordinary picker.
