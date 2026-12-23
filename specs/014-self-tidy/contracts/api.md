# API: The App Tidies Up by Itself

All endpoints need a session.

- Every place object gains `"autoFilled": ("tags" | "area")[]`.
- A single place also gains `"turnedDownOften": number | null`: days turned down, from 3 on. It is null in lists.
- `POST /api/picks` accepts `"passed": string[]` (at most 500 place IDs passed over in this round; unknown ones are ignored).
- `DELETE /api/places/{id}/turn-downs` → 200 with the place; 404 when there is no such place.
