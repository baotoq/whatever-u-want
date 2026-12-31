# HTTP API Contract: Paste to Save

`POST /api/quick-add` was replaced in [feature 035](../../035-review-before-save/plan.md).

Session required, `no-store`.

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/quick-add` | `{"text": "<≤ 4000 chars>", "force"?: true}` | `200 <result>` | `422`; `429 too_many_lookups` |
| `GET /api/pictures/{id}` | `?size=small` | `200 image/jpeg` | `404` |

```json
{"place": <place>, "guessedName": true, "matches": [], "reason": null}
```

- Saved: `place` is set. Not saved: `place` is `null` and either `matches` has the existing places, or `reason` is `no_link`,
  `not_one_place` or `unreachable`.
