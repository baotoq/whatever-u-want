# Implementation Plan: The Place for This Week's Date

**Branch**: `016-weekly-date` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

One row, `date_plans`, replaces the suggestion per day: the place, its day and meal, what was turned down and who locked it in. A place
locked in for a later day becomes a normal pick just before the first request on or after that day, like "Đã đi" since feature 011. The
picker also looks at the kinds of food of the last three meals and at lunch or dinner. Fourteen static calendar files carry the reminder.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: new table `date_plans` with at most one row; two columns on `picks`; `daily_suggestions` is no longer used

**External services**: none; the partner's calendar app loads a public file or opens a Google Calendar link

**Testing**: Go tests on Postgres; e2e for every story in `e2e/week.spec.ts` and `e2e/today.spec.ts` (constitution V)

**Constraints**: $0/month; no job, no notification; at most 12 Vercel functions

**Scale/Scope**: 2 users, about one meal a week, a few hundred places

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Same place for both; either changes, locks in, moves or reopens it; who did it is shown. | Pass |
| II. Simple First | No job, queue or notification; becoming a meal happens on the next request. | Pass |
| III. Go Behind Thin Routes | Handlers behind the catch-all, logic in `internal/today` and `internal/picker`, versioned migration. One `route.ts` for the calendar files: they must be static and public, and Go handlers cannot be prerendered. | Pass, reason named |
| IV. Zero Cost | Static files; nothing new to pay for. | Pass |
| V. Meaningful Tests Only | Rules on Postgres, e2e per story. | Pass |
| VI. Private by Default | Session for every endpoint. The calendar files are public like the icons and hold only a weekday, a time and the app's address. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/{date_plan,pick}.go, ent/migrate/migrations/    # daily_suggestion.go goes
internal/
├── today/
│   ├── today.go                  # read, lock, change, start over, choose, move, reopen
│   ├── plan.go                   # when a plan ends, usual day and meal
│   ├── settle.go                 # locked in for a day → pick, before marking "Đã đi"
│   └── last_meal.go              # was yesterday.go; 7 days
├── tiktoklink/food.go            # kinds of food and meal of a text
├── picker/{choose,picker,variety}.go
├── places/{gap,turndowns}.go     # time limits
├── history/timeline.go           # when a meal was locked in ahead
└── api/{today,picker,router}.go
app/calendar/[file]/route.ts      # static calendar files
lib/{today,calendar,places,history,offline-data}.ts
components/today/{today-card,date-sheet,last-meal-line,lock-buttons}.tsx, use-today-action.ts
app/(app)/{pick,missed,place}/page.tsx, components/history/history-entry.tsx
e2e/week.spec.ts, e2e/plan.ts, e2e/{today,tidy,missed,rating,offline,history,picker,taste}.spec.ts, e2e/shifttime/
```

## Risks

| Risk | Mitigation |
|---|---|
| The migration runs while the old version still serves | It only adds; `daily_suggestions` stays for one release, so a rollback works too |
| A stored list from before the update has no plan in it | The card ignores it and waits for the server |
| Calendar links behave differently on real phones | Two ways, both without leaving the app stuck; checked by hand after deploy |
| Words name the wrong kind of food | Only changes chances, never drops a place |

## Complexity Tracking

No violations against constitution v1.2.0.
