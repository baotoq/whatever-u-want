# UI Contract: One Look for the Whole App

No API change. What a new screen uses:

| For | Use | Not |
|---|---|---|
| An action or a link to a page | `Button`, with `asChild` for a link; `outline` when it is not the main one | Grey text that is a link |
| A tag or filter that can be tapped | `Chip`; `selected` only where chosen and not chosen stand together | A `Badge` inside a `button` |
| A tag or status that only informs | `Badge` | `Chip` |
| A card | `rounded-4xl bg-card shadow-md ring-1 ring-foreground/5` | A border of its own |
| Rejecting, deleting, errors | variant `destructive`, or `text-destructive` for a message | Red for anything else |
| Going back | `BackButton` ([feature 030](../../030-going-back/spec.md)) | `Link` with an arrow |
