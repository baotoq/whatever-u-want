# Research: 20 More Ready-Made Tags

No outside service and no new dependency; design decisions only.

## R1. A migration, not code

**Decision**: the tags are inserted once by a migration with `ON CONFLICT ("name_key") DO NOTHING`, as the first ten were.

- `name_key` has no capitals and no accents, so "Hải Sản" of the couple is found and kept.
- A tag that a partner deletes stays deleted, because the migration runs once.
- Undoing the migration removes only tags that no place uses.
- **Alternative**: adding missing tags whenever the app starts. It would bring back deleted ones.

## R2. Words and look-alikes

Each tag has words that select it and phrases that do not count (`words.json`):

| Tag | Selected by | Not by |
|---|---|---|
| thái | tom yum, pad thai, thái lan | chè thái, Phạm Hồng Thái, Thái Nguyên |
| nhậu | bia, beer | bò bía, không nhậu |
| máy lạnh | điều hòa, air conditioned | không có máy lạnh |
| view đẹp | rooftop, view sông | "triệu view" has no word of the list |

Dishes bring their tags along (`dishes.json`), so "dimsum" selects "trung hoa" and "ốc" selects "hải sản".

## R3. Saved places stay as they are

**Decision**: nothing is tagged because the tags arrived. A wrong guess on a new link is seen in the form or right after saving; on a hundred old places nobody would look.

## R4. Not translated

Tags are data that the couple renames, so they have one name in both languages of the app, as decided in feature 021.

## R5. Which foods are popular

**Decision**: cơm, món nước, mì cay, bánh mì, gà rán, pizza, ốc, healthy.

- [Grab's 2022 orders](https://vietcetera.com/en/heres-what-vietnamese-have-been-ordering-on-grab-in-2022) name milk tea, cơm tấm, fried chicken, bánh mì and coffee. Milk tea and coffee were tags already.
- "món nước" stands for phở, bún, hủ tiếu and the like, as in the cravings of feature 022, so one tap covers them all.
- Pizza, mì cay, ốc and healthy are a judgement: no public ranking of dishes or of tags was found, and the lists of Foody and GrabFood could not be read.
- "ốc quế" (a cone) and "bún ốc" do not select "ốc"; "bún chả", "phở cuốn" and other dry dishes do not select "món nước".
