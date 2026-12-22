# Research: Fill a Place From a TikTok Link

**Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

Measured from the development machine in Vietnam with the app's own User-Agent, signed out, on 8
public food videos plus a few deliberately wrong links.

## R1. Where the caption comes from

**Decision**: fetch the public post page `https://www.tiktok.com/@<user>/video/<id>` and read the
JSON in `<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">`, at
`__DEFAULT_SCOPE__["webapp.video-detail"].itemInfo.itemStruct`.

**Why not oEmbed**: TikTok's documentation still shows a caption in the oEmbed `title`, but the
endpoint no longer returns it.

| Source | Answer | Caption |
|---|---|---|
| `www.tiktok.com/oembed?url=…` | 200 in 0.2–0.7 s, embed code and post ID only; also 200 for a post that does not exist | No, for all 8 videos |
| `/player/v1/<id>`, `/embed/v2/<id>` | 200, 40 KB | No (and `/embed/v2` is disallowed by robots.txt) |
| Post page | 200, 440–490 KB, 0.75–1.95 s | Yes, for all 7 that still exist |

What the page gives:

- `desc`: the caption on **one line**, line breaks lost.
- `contents[].desc`: the caption **line by line**. The pin rule (FR-012) needs these lines.
- `statusCode`: `0` when readable; `10204` for deleted and non-existent posts, still HTTP 200.
- `poi`: the location tag, when the creator set one (R9).
- The user name in the path does not matter: any `@name` with the right ID returns the post.

`robots.txt` does not disallow post pages for general clients. It does disallow a list of named AI
crawlers; this feature is not one, and makes one request per link a partner pastes.

**Alternatives considered**: the official Display API needs a developer account and the creator's
consent (FR-006, FR-024). Third-party caption services need a key or are unofficial proxies. Reading
the page from the partner's browser is blocked by CORS.

## R2. Does the page answer from Vercel?

**Yes.** Measured on 2026-12-22 with a temporary route on a preview deployment, function region `sin1`, the same
public video 5 times:

| Status | Size | Caption | Time |
|---|---|---|---|
| 200, 5 of 5 | 424–427 KB | 5 of 5 | 1.1, 1.3, 1.5, 1.5 and 2.7 s |

The slowest was the first call. Five calls in half a minute say nothing about blocking over weeks. The parser
treats a page without the JSON as `unreachable`, so a later block degrades to manual entry.

## R3. Short links

**Decision**: accept `vt.tiktok.com/<code>`, `vm.tiktok.com/<code>` and `www.tiktok.com/t/<code>`.
Follow `Location` headers only, `https`, at most 3 hops, 2 s each, every hop on a TikTok host.

An unknown code redirects to the TikTok home page and a campaign link to `/activity/…`; both end as
`not_a_post`. Any host outside the list stops the lookup (FR-004).

003's `Resolver` already does exactly this with the host rule passed in. It moves to
`internal/platform/redirect` and both packages use it. No behaviour change for Maps links.

**Not verified**: the redirect of a live short link to a video. No public one was at hand; the first
real share from a phone covers it (quickstart).

## R4. Post links and identity

**Decision**: the post ID (digits after `/video/` or `/photo/`) is the identity. Links are rewritten to
`https://www.tiktok.com/@<user>/video/<id>` (or `/photo/<id>`) without parameters.

**Photo posts**: a `/photo/` address returned a page without `webapp.video-detail`. That address was
made from a video's ID, so it does not prove real photo posts fail. `/video/<photo id>` is the likely
way to read them and needs a real photo link to confirm. Until then a photo post is recognised, tried
through `/video/<id>`, and reported as unreadable if that gives nothing.

## R5. Duplicates without a new column

**Decision**: the form replaces the pasted link with the canonical one, in the link field and inside the
note. Duplicates are places whose `maps_url` or `note` contains `/video/<id>` or `/photo/<id>` followed
by a non-digit or the end. No column and no migration, as the spec asks ("adds no new stored field").

003 already replaces the pasted text with the link it found. Only the link changes, never the words
around it.

**Limit**: a short link saved before this feature, or while the lookup failed, is not recognised until
someone uses "Lấy từ link" on that place.

**Alternative**: a `tiktok_post_id` column like 003's `maps_place_id`. Faster, but it needs clearing
rules for a link that can sit in two fields. A scan over a few hundred rows is enough here.

## R6. Matching words: accents matter when they are written

**Decision**: a caption word that carries Vietnamese accents matches only the same accents; a word
without accents matches the folded form. Case never matters.

FR-007 says to ignore diacritics. Taken literally, the starter tags would misfire on the most common
words in food captions:

| Caption | Folded | Wrong tag |
|---|---|---|
| "ngon **nhất**" | nhat | nhật |
| "bán **chạy**" | chay | chay |
| "**hạn** chế" | han | hàn |
| "**cây**" | cay | cay |

That alone would break SC-002 (at most 2 wrong tags in 20). With the rule, "lau" and "#lau" still give
"lẩu". In a caption that uses accents elsewhere, a word without them is taken as it is. Captions written entirely
without accents keep the ambiguity, so there an accented one-word term does not match, except "lau" and "nuong";
two words do ("mon nhat", "gia re").

Phrases that contain a tag word but mean something else are skipped: "sinh nhật", "chủ nhật".

**Hashtags** are compared as a whole, with spaces removed from the term: `#bunbo` = "bún bò", `#quan1` =
"Quận 1". Longer joined tags (`#laubongonsaigon`) are not split; splitting guesses too much.

## R7. Dishes

**Decision**: an embedded list of about 160 dishes, longest match first, so "lẩu bò" wins over "lẩu". The
result is joined with ", " in caption order without repeats, cut at a whole dish within 300 characters.
A dish can also name tags: "lẩu thái" gives the tag "lẩu", if that tag exists.

A dish inside the place's own name on the pin line counts too: "Lẩu Bò Tí Chuột" gives "lẩu bò".

## R8. Districts

**Decision**: the 25 district names from 003 plus the 12 inner districts of Hanoi, names only.

- 003's list covers Ho Chi Minh City **and Đà Lạt**, the two places the owner named for 003. Spec 008 says
  Ho Chi Minh City and Hanoi. The plan covers all three, since Đà Lạt is already there and is where they eat.
- "Phường X" or "P. X" is a ward, not a district, as in 003.
- "Hai Bà Trưng" is also a street in Ho Chi Minh City and Đà Lạt ("Phở Anh Hai - Hai Bà Trưng, Đà Lạt" is a
  real caption from the sample). It counts only after "quận" or "Q.".
- Exactly one district fills the area; several are listed in the message (spec edge case). "nành bò đà lạt …
  ba đình" is a real caption that correctly ends up empty.

## R9. The location tag is public after all

The first draft of the spec ruled out the video's location tag as "not available without signing in". It is in
the same page. Of the 7 readable videos:

| Tag on the video | Count | Example |
|---|---|---|
| The place itself, with address | 2 | "KUAI JIE ZHAO HOTPOT", "40 Võ Văn Tần, Ward 6, District 3, Ho Chi Minh" |
| Only a city or district | 2 | "Thành phố Đà Lạt" |
| None | 3 | |

For the first example the caption names neither place nor district, so the tag is the only source. It costs no
extra request.

**Decision** (owner, 2026-12-22): use it, as FR-025. The caption wins. When it gives no name, use the tag's name
if its category is "Food and Drink". When it gives no district, use the one in the tag's address, or in its name
for a tag like "District 1". When the caption names several, the tag decides if it is one of them.

**Not verified**: only one tag's category was looked at ("Food and Drink", language not varied). A category in
another language would leave the name empty, not wrong.

## R10. Limits

- Total budget 4.5 s as in 003: redirects first, then the page. At 0.75–1.95 s per page there is room.
- The JSON ended at 420–465 KB; read at most 2 MB, then give up.
- The quota is 003's: 30 outside lookups per partner per hour, one counter shared by Maps and TikTok. It moves
  to `internal/quota`. One paste counts once, whatever the number of requests.
- Logs carry the reason and counts, never the caption or the link (FR-023).

## R11. Check on real captions

The finished classifier on 20 real food videos (2026-12-22), with the 10 starter tags:

| Criterion | Result |
|---|---|
| At least one fitting tag (SC-002: ≥ 15) | 17 |
| A tag that does not fit (≤ 2) | 1: "Hương Việt", a restaurant's name, gives "việt" |
| District right when exactly one is named (SC-003) | all |
| Wrong name (SC-004: ≤ 2) | 0; 3 names filled, 2 of them only from the tagged location |

The sample came from a web search, not from what the couple shares, so it is a first indication.
