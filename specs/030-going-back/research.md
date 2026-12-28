# Research: Going Back Goes Back

## R1. Back or replace

**Decision**: go back when the page before is the wanted one, otherwise replace the current page.

| Way | What is wrong with it |
|---|---|
| Open the page as a new one (before) | The page that was left stays behind it |
| Always replace | List, place, place: one swipe back seems to do nothing |
| Always go back | From a link or another page it leads somewhere else, or out of the app |

## R2. What the page before is

**Decision**: the [Navigation API](https://developer.mozilla.org/docs/Web/API/Navigation_API), `navigation.entries()`.

- The older History API does not tell the address of the page before.
- A browser without it always replaces. That keeps the promise about the edit page and can leave a place in the history twice.
- **Alternative**: keep a list of visited pages in the app. It is lost on a reload and wrong after a swipe that the app does not see.

## R3. Which page is the same

The path has to match and the parameters named by the arrow. `/place?id=1` is not `/place?id=2`, but `/?tag=lẩu` is the list that `/` names, so
the filters come back.
