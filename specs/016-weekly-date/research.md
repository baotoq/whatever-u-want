# Research: The Place for This Week's Date

## R1. One row for the next date

There is only ever one date ahead, so `date_plans` has one row that starts over when a date is done. Every change locks it, so two taps are
handled one after the other, as in feature 011. Rejected: a row per calendar week. After a Saturday date it needs "this" and "next" week
side by side on Sunday.

## R2. When a plan ends

It ends once its day is over and a meal took place on or after that day, at the latest after the Sunday of that week. So a missed Saturday
still leaves Sunday, and a forgotten "Chốt" does not keep one place for weeks. An open day counts from the day the plan started. A meal at
the planned place before its day ends the plan as well.

## R3. The usual day is set when the plan starts

It is worked out from the picks of the last 8 weeks and written into the row. Working it out on every read would let an extra meal on
Wednesday move Saturday's date. One past meal is enough: a wrong guess costs one tap, and the next real date corrects it.

## R4. From "locked in for Saturday" to a meal

Before every signed-in request, right before "Đã đi" is marked, one statement turns a due lock-in into a pick and clears it in the row.

- The pick's time is the start of its day, so anything locked in on that day later is the day's last one and wins, as before.
- `agreed_at` keeps the moment of the tap, for "Em chốt từ thứ Tư"; `meal` keeps lunch or dinner for the next guess.
- Rejected: a pick dated in the future. History, summary, "last eaten" and "recent" would all have to leave it out.

## R5. Kinds of food and lunch or dinner

Tags alone are not enough: "việt" covers phở and grilled fish, and "view đẹp" is no food. So the word lists of feature 008 read the name,
dishes and tags:

- lẩu, nướng, nhật, hàn, chay, cà phê are kinds. Other dishes count by their base (bún, phở, mì, cơm, ...) or, without one, by themselves.
- Dinner: lẩu, nướng, ốc, hải sản, steak. Lunch: bún, phở, mì, hủ tiếu, miến, cơm, cháo, xôi, bánh mì, bánh canh, bánh cuốn, bò né. A place
  with both suits both.
- The last meal's kinds divide the chance by 4, those of the two before by 2; the meal multiplies or divides it by 1.5, like the learned taste.

## R6. Time limits

With one meal a week, 7 days hold one meal and 30 days four, so nearly every place would be "Lâu rồi chưa ăn". The new limits are about 4 and 8
dates. A place shows at most once per date, so 3 turn-downs in 60 days hardly ever happen: 2 in half a year already say enough.

## R7. Calendar

- A link to an `.ics` file on the same site leaves an iPhone's home-screen app on an empty page without a way back
  ([seen on a real iPhone](https://github.com/boopuddin64-netizen/docmind/pull/12)). `webcal://` hands the address to the Calendar app
  instead, which subscribes to it.
- The Calendar app has no session, so the file must be public: one static file per weekday and meal, with nothing about the couple in it.
- Google Calendar takes a prefilled event with `recur` in its link
  ([community reference](https://github.com/InteractionDesignFoundation/add-event-to-calendar-docs/blob/main/services/google.md)); Google does not
  document it.
- Times are in UTC. Vietnam has no summer time, and both events fall on the same weekday there.
- Rejected: a personal feed with the place's name in it. It would put the couple's plans behind a secret address; that is for the owner to decide.
