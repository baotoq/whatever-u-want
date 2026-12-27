# Data Model: An Open App Gets New Versions

Nothing is stored. Each deploy has a build ID in `/sw.js` (feature 007); a different one is a new version.

| State in memory | Meaning |
|---|---|
| `hadVersion` | A service worker was in charge when the page was loaded |
| `outdated` | Another one has taken over since |
