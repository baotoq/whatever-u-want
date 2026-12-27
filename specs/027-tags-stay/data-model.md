# Data Model: Chosen Tags Stay

Nothing is stored. While the form is open, the tag field keeps:

| State | Meaning |
|---|---|
| `value` | The chosen tags, in order; part of the form |
| `removed` | Names taken off, the latest first, each once |

The tags to choose from are `removed`, then the couple's tags, without the chosen ones and narrowed by what is typed.
