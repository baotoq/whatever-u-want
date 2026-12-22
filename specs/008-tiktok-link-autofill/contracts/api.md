# HTTP API Contract: Fill a Place From a TikTok Link

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Same conventions as [003](../../003-maps-link-autofill/contracts/api.md): session cookie required, strict JSON,
64 KiB body limit, `Cache-Control: no-store`, served by the existing catch-all route.

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/tiktok/lookup` | `{"text": "<≤ 4000 chars>", "placeId"?: "<uuid being edited>"}` | `200 <lookup>` | `401`; `422` empty or too long `text`, invalid `placeId`; `429 {"error":"too_many_lookups","retryAt":"<time>"}` |

```json
{
  "link": "https://www.tiktok.com/@binhprincess/video/7573678209410108680",
  "caption": "Bạn đang tìm lẩu bò ngon ở Quận 1…\n📍 Lẩu Bò Tí Chuột – 1–3 Cao Bá Nhạ, …, Q1, TP.HCM",
  "name": "Lẩu Bò Tí Chuột",
  "dishes": "lẩu bò, vịt nướng, bò viên",
  "area": "Quận 1",
  "areasFound": [],
  "tags": ["lẩu", "nướng"],
  "matches": [],
  "reason": null
}
```

| `reason` | Meaning | Outside call |
|---|---|---|
| `not_tiktok` | No TikTok link in `text`; `link` is `null` | No |
| `not_a_post` | Profile, hashtag, sound, search or home page | Only for a short link |
| `unreachable` | Timeout, error, redirect away from TikTok, deleted or private post, or a page without the data | Yes |
| `no_caption` | The post has no text, or only emoji, and the tagged location gives nothing | Yes |
| `nothing_found` | Neither the caption nor the tagged location gives a tag, dish, district or name | Yes |

- `matches` is filled whenever the post ID is known, also with `unreachable` and `no_caption`.
- The lookup writes nothing except the quota counter, and answers within 5 s.
- Requests to TikTok carry only the link and the app's User-Agent (FR-022).

## Messages in the form

| Case | Text |
|---|---|
| Loading | Đang đọc link TikTok… |
| `not_a_post` | Link này không trỏ tới một video |
| `unreachable` | Không đọc được video này, vẫn lưu link được |
| `no_caption` | Video này không có caption để đọc |
| `nothing_found` | Không thấy tag, món hay khu vực trong caption |
| `areasFound` | Caption nhắc nhiều khu vực: Quận 1, Quận 3 |
| Note shortened | Caption dài quá nên đã rút gọn |
