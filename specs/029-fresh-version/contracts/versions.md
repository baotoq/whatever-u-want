# Contract: New Versions

No API change. Between the app and the browser:

| Event | The app |
|---|---|
| Start, in production | registers `/sw.js` |
| `visibilitychange` to visible | `registration.update()`; a failure is ignored |
| `controllerchange` | is outdated, if a service worker was in charge before |
| The path changes | reloads, if it is outdated and online |

`/sw.js` must not be cached and must differ in every deploy, both from feature 007.
