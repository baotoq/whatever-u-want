# Research: The App Learns the Couple's Taste

- **Net score per place, not share of good signs**: turn-downs exist only since 014. Until some collect, almost every sign is good and
  shares would all be 100%. The average net score per place also learns from choices alone.
- **Formula**: per place `min(3, meals + "Ngon") - min(3, days turned down + "Dở" + blacklisted)`. A tag's lean is its places' average
  minus the average of all places, limited to -1…1; below 0.25 it is noise and counts as none. A place's lean is the average of its
  learned tags. The chance is multiplied by `1.5^lean`.
- **Places without signs count as 0**: "chosen 6 times" means more for 4 places than for 40.
- **Not stored**: a few hundred rows are cheap to read, and undo, deletion and corrected tags work without extra code.
- **Final choices only**: picks with outcome `marked` or `kept`; replaced ones of the same day are `skipped`.
- **Feedback loop**: a liked kind comes up more and so is chosen more. The limit of 1.5 and the average keep it bounded.
- **Rated places keep their rating only**: counting a rating on the place and again through its tag would count it twice.
