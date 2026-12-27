# Contract: Word Lists

No API change. `POST /api/tiktok/lookup` and `POST /api/quick-add` can answer with the new tags, as long as they exist.

One entry of `internal/tiktoklink/words.json`:

```json
{"tag": "nhậu", "words": ["bia", "beer"], "not": ["bò bía", "không nhậu"]}
```

- `tag`: the name of a tag; it also counts as a word.
- `words`: whole words or phrases that select it.
- `not`: longer phrases in which a word does not count.
