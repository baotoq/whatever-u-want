# Contract: Two Languages

No API change. The app turns the codes of the API into texts; the server sends no sentences, except to the shortcut "Lưu quán", in Vietnamese.

## Calendar files (feature 016)

| Address | Language |
|---|---|
| `/calendar/<weekday>-<meal>.ics` | Vietnamese, as before, so events added earlier keep working |
| `/calendar/<weekday>-<meal>-en.ics` | English |

`<weekday>` is `sun` to `sat`, `<meal>` is `lunch` or `dinner`. Both files of a day and meal have the same `UID`.

## For new texts

A text goes into both files in `messages/`. Components read it with `useT()`; functions in `lib/` take the texts as an argument.
