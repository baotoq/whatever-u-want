# API: The Place for This Week's Date

All endpoints need a session. Those under `/api/today` answer with the state after the change:

```json
{
  "day": "2026-12-24",
  "pick": null,
  "suggestion": { "...": "place of the next date, open or locked in; null when a meal is locked in for today or nothing is left" },
  "plan": { "day": "2026-12-26", "meal": "dinner", "lockedBy": { "id": 2, "displayName": "Em" }, "lockedAt": "2026-12-24T05:00:00Z" },
  "turnedDown": { "name": "Phở Thìn", "by": { "id": 1, "displayName": "Anh" } },
  "exhausted": false,
  "lastMeal": { "pickId": "…", "day": "2026-12-19", "placeId": "…", "placeName": "…", "hasPhoto": false, "photo": null, "canRate": true, "ratings": [] }
}
```

`plan.day` is null when no day is known, and today when the planned day has passed. `lastMeal` replaces `yesterday`.
`pickPhoto` and `lastMeal.photo` are the photo of that meal as in [feature 009](../../009-meal-photos/contracts/api.md), or null.

| Endpoint | Body | Effect |
|---|---|---|
| `GET /api/today` | | |
| `POST /api/today/lock` | `{placeId, day?, meal?}` | Locks the shown place in for `day`, else the planned day. 422 `day: required` when neither is known. Nothing when `placeId` is no longer shown or something is locked in |
| `POST /api/today/change` | `{placeId}` | Turns the shown place down, locked in or not |
| `POST /api/today/restart` | | Forgets what was turned down, when nothing is left |
| `PUT /api/today/day` | `{day, meal}` | Moves the date |
| `PUT /api/today/place` | `{placeId, passed?}` | Locks this place in for the planned day, replacing any other; `passed` as in `POST /api/picks` |
| `DELETE /api/today/lock` | | Opens a lock-in for a later day again |

`day` is one of the next 7 days, today included, else 422 `day: invalid`; `meal` is `lunch` or `dinner`. A place that is blacklisted gives 409,
an unknown one 404.

- `POST /api/picker/suggest` also takes `meal`.
- `POST /api/picks` stays as it is: for today.
- Picks (`/api/today`, `/api/picks`, `/api/picks/today`) also have `agreedAt` and `meal`, both nullable; "Không đi" returns them and its undo
  takes them back. Both work for meals of the last 7 days.

## Calendar files

`GET /calendar/{sun…sat}-{lunch|dinner}.ics`, public and static, `text/calendar`: one weekly event with an alarm 3 hours before.
