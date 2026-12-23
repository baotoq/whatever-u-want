# Research: The App Tidies Up by Itself

- **When to fill in**: right after saving, plus places with `fill_checked = false` before a signed-in request. A SQL migration cannot
  apply the word lists; a job is not allowed in this phase.
- **Leaving partners' choices alone**: one state per field (`open`, `filled`, `closed`). Comparing with "empty" alone would bring a
  removed tag back.
- **Districts in free text**: feature 008 also accepts bare names anywhere. In a place's name that turns "Bánh tráng nướng Đà Lạt"
  into an area, so here a bare name counts only when it stands alone between commas or line ends.
- **No lookups**: resolving old short links on its own would use up the partner's hourly lookups without them knowing.
- **Counting days, not taps**: one evening of browsing says less than the same answer on several days.
- **Picker passes**: sent with the choice, so "Quay lại" and abandoned rounds need no undo on the server.
- **Counting since the last choice**: derived from `picks`, so deleting a wrong choice restores the count by itself.
- **Weights**: multiplied by 4 (16 normal, 8 recent, 32 long unpicked) so that a quarter of the smallest stays above zero.
