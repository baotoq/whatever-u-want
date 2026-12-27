# Research: An Open App Gets New Versions

## R1. When to look

**Decision**: when the app becomes visible (`visibilitychange`), with `registration.update()`.

- The browser looks by itself when a page is loaded. An installed app that stays open never loads one.
- **Alternative**: look every few minutes. It costs requests while nobody is there, and phones stop timers in the background.

## R2. When to change over

**Decision**: the new service worker takes over at once, as in feature 007, and the app remembers that it is outdated. It reloads on the next
change of the path.

- A page change is the moment when nothing is half done on the screen.
- **Alternative**: reload at once. It would empty a form.
- **Alternative**: a message with a button. One more thing to understand, for something that needs no decision.
- Between the two, the old pages run with the new service worker. That is safe for as long as they stay on what is loaded.

## R3. The first visit

The first service worker of a phone also "takes over". The app only counts it as a new version when one was in charge before.
