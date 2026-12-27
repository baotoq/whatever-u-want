# Research: New Places This Week

## R1. Where new places come from

**Decision**: TikTok's [creator embed](https://developers.tiktok.com/docs/en/embed-creator-profiles) for reviewers the couple chooses. It is
documented, free and shows up to ten of the newest videos.

| Alternative | Why not |
|---|---|
| Research API | For research institutions only |
| Display API | Every creator would have to agree |
| Services that collect TikTok data | Paid by use, against principle IV, and against TikTok's terms |

The price: the app shows what is new from people they trust, not what is trending.

## R2. The frame without `embed.js`

**Decision**: the app puts TikTok's page `/embed/@name` into a frame by itself (#5).

- The documented script only adds a frame with this same page. On 2026-12-27 the version TikTok served to the US asked for a file that does not
  exist, so nothing showed.
- Without the script no code of TikTok runs in the app's page, where it could use the session of the signed-in partner.
- The address of the frame and its messages are not documented (see [contracts/api.md](./contracts/api.md)). If they change, the screen falls
  back to the link to the profile.
- The frame counts as loaded when it reports its height. TikTok's error pages never do, so they lead to the fallback too: after 12 seconds, or
  4 seconds after the frame has loaded.

## R3. Whose week it is

**Decision**: the week is stored with the reviewer and settled on the first read of the week: the one not shown for the longest time.

- The rows are locked in one order, so two phones that open the app at once agree.
- **Alternative**: working it out from the number of the week. Adding or removing somebody would change this week's reviewer.
- **Alternative**: a job on Monday. Not allowed before phase 3 (principle II).

## R4. Reading a name

A typed name, a link to a profile or a video, and a short link all lead to the name. Only a short link has to be followed; that counts towards
the limit of feature 003. Whether the name exists is not checked, because TikTok's embed says so.
