# Implementation Plan: A Pasted Link as a Shop or a Cinema

**Spec**: [spec.md](./spec.md)

## Approach

- `POST /api/quick-add/read` also answers `shopSuggestions` (tags) and `cinemas` (`id` and `name` of cinemas saved from the link), and `matches` has shops too. `suggestions` keeps its meaning, so a phone with the old version still works.
- A shop is saved with `POST /api/quick-add/save` and `kind: "shopping"`, a cinema with the existing `POST /api/cinemas`. Nothing new to save.
- `internal/cinemas/match.go` compares links in Go: there are few cinemas, and no column or migration is needed.
- `components/quick-add/review-draft.tsx` keeps the taps of each kind apart.

## Constitution Check

No table, no dependency, no extra lookup. Both partners see what is saved alike.
