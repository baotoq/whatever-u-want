# HTTP API Contract: A Place Ready When the App Opens

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Conventions as in [feature 001](../../001-places-management/contracts/api.md). Session required, `no-store`.

| Method & path | Body | Success |
|---|---|---|
| `GET /api/today` | – | `200 <today>` |
| `POST /api/today/lock` | `{"placeId"}` | `200 <today>`; no second lock-in on the same day. `404` or `409` as `POST /api/picks` |
| `POST /api/today/change` | `{"placeId"}` turned down | `200 <today>`; unchanged when it is not the suggestion any more |
| `POST /api/today/restart` | – | `200 <today>` with nothing turned down |
| `POST /api/picks/{id}/not-gone` | – | `200 {"placeId", "at", "by", "marked"}`; `404` when it is not yesterday's final lock-in |
| `POST /api/picks/undo-not-gone` | the answer above | `204`; `422` when `at` is not yesterday |

```json
{
  "day": "2026-12-22",
  "pick": null,
  "suggestion": <place> ,
  "turnedDown": {"name": "Phở Thìn", "by": {"id": 2, "displayName": "Em"}},
  "exhausted": false,
  "yesterday": {"pickId": "…", "placeName": "Lẩu Cô Ba", "hasPhoto": false}
}
```

`GET /api/offline/snapshot` gains `"today": <today>`. All other responses keep their shape.

## Texts

| Case | Text |
|---|---|
| Card | Hôm nay ăn quán này nhé? · Chốt · Đổi |
| Turned down | {tên} đổi {tên quán} |
| Locked in | Hôm nay ăn {tên quán} · {tên} chốt lúc {giờ} · Chọn bữa khác |
| Nothing left | Đổi hết quán rồi 🙃 · Xem lại từ đầu |
| Yesterday | Hôm qua ăn {tên quán} · Không đi |
| With a photo | Bỏ lần chốt hôm qua? Ảnh của lần này cũng bị xoá, không lấy lại được. |
| Done | Đã bỏ lần chốt hôm qua · Hoàn tác |
