# Research: Where to Go After the Meal

No outside service and no new dependency; design decisions only.

## R1. Telling a café from a restaurant

Feature 016 already reads the kinds of food out of a place's name, dishes and tags. A place counts as a café when all kinds found are drinks or
sweets from the dish list of feature 008: cà phê, trà sữa, chè, kem, bánh ngọt, bánh flan, bingsu, sữa chua, sữa đậu nành, sinh tố, matcha, and
the word "tráng miệng".

- One other kind is enough to be a place to eat. "Việt" is no kind to vary, but it does say that there is food.
- Without any kind found, nothing changes: better a café offered for dinner than a restaurant that never comes up.
- Rejected: a switch in the form. It would have to be set for every place, and the tag "cà phê" already is one.

## R2. Which one

- The distance and the exclusions are those of the backups (feature 017), so both share one query.
- The closest café would be the same one every week for a couple with a favourite neighbourhood. Within 1 km the walk does not matter, so there
  they take turns: the number of the week picks one from the list. It is the same on both phones and needs no storage.
- Beyond that the distance counts, so it is the closest one up to 3 km.

## R3. Leaving cafés out of the draw

They are taken out before drawing, as long as something else is left. Rejected: a low chance. Feature 016 only shifts chances, because its food
words may be wrong; here a tap on the wrong place costs a dinner, and R1 only acts on clear words.

- A tag filter in the picker is a wish of its own ("cà phê"), so nothing is taken out then.
- When everything else was turned down, cafés come up before "Đổi hết quán rồi".
