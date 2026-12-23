# API: The App Learns the Couple's Taste

Both endpoints need a session.

- `GET /api/tags/taste` → `{"items": [{"tagId", "verdict": "more" | "less" | null, "meals", "turnedDown", "ignored"}]}`, one per tag.
  `verdict` is null while `ignored` is true or too little is known.
- `PUT /api/tags/{id}/taste` with `{"ignored": boolean}` → 204; 404 when there is no such tag.
