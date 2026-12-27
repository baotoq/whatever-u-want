# Research: What Are You Craving?

No outside service and no new dependency; design decisions only.

## R1. Knowing what a place serves

**Decision**: a word list per craving, matched against name, dishes and tags with the matcher of feature 008.

- Every saved place works at once; nobody has to label anything.
- **Alternative**: a field on the place. It would be empty for every saved place.
- **Alternative**: AI. Not needed for clear words, and against principle IV when billed by use.
- A place that the words do not reveal fits no craving. Adding a dish or a tag corrects that, and a wrong guess is corrected in the list.

## R2. Look-alikes

Each craving has phrases that do not count, because the longer phrase means something else:

| Craving | Not |
|---|---|
| Món nước | bún chả, hủ tiếu khô, mì xào |
| Đồ nướng | bún thịt nướng, bánh tráng nướng |
| Hải sản | mắm tôm, riêu cua |
| Đồ Nhật | sinh nhật, chủ nhật |
| Đồ Hàn | the street Hàn Thuyên |

## R3. On the server

**Decision**: the picker's own draw, limited to places that fit. Rejected places, ratings, recent meals and turn-downs then count as always, and the word
lists stay in one place. Suggesting needs a connection already.

- The rule of feature 019, no café as the meal, is off for a craving: "Cà phê" and "Đồ ngọt" would never find anything.

## R4. The craving is in the address

**Decision**: `/pick?craving=soup`, with its own filters, apart from the saved ones of "Hôm nay ăn gì?".

- A craving lasts one meal. A price filter left on last week would leave the tap without an answer.
- Reload and going back find the same craving.

## R5. Six, then twelve

The first version had six: món nước, cơm, ăn nhẹ, ăn cho đã, đồ cay, đồ ngọt. Đồ nướng, hải sản, đồ Nhật, đồ Hàn, đồ chay and cà phê followed (#11),
and the buttons went to four a row to save height.
