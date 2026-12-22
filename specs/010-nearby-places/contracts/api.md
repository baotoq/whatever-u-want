# HTTP API Contract: Places Near Me

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Conventions as in [feature 001](../../001-places-management/contracts/api.md). Session required, `no-store`.

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `PUT /api/places/{id}/position` | `{"lat": 10.77, "lng": 106.70}` | `200 <place>` | `404`; `422` outside Vietnam or not a number |
| `DELETE /api/places/{id}/position` | – | `200 <place>` | `404` |
| `POST /api/places/{id}/position/find` | – | `200 {"found": true, "place": <place>}` | `404`; `429 too_many_lookups` with `retryAt` |

- `PUT` is "Đang ở quán này". It is the only request that carries a partner's location, sent after a prompt that says so.
  The handler logs the place ID and never the numbers.
- `find` reads the place's own link. It never replaces an existing position.

## Additions

| Where | Change |
|---|---|
| Every place object | `"position": {"lat", "lng", "exact", "by"} \| null` |
| `POST /api/maps/lookup` | `"position": {"lat", "lng"} \| null` when the link has one |
| `POST /api/places`, `PATCH /api/places/{id}` | optional `"position"` from that lookup, kept only when `mapsUrl` is sent with it |
| `PATCH /api/places/{id}` | optional `"dropPosition": true` when the link changed and the partner no longer wants the position they set |
| `POST /api/picker/suggest` | optional `"within": ["<id>", …]`, at most 500 |

## Texts

| Case | Text |
|---|---|
| Entry | Gần đây |
| Prompt for a position | Lưu chỗ bạn đang đứng làm vị trí của {tên quán}? Cả hai sẽ thấy. |
| Refused | App chưa được xem vị trí. Bật trong cài đặt của trình duyệt, hoặc lọc theo khu vực nhé. |
| Timeout | Chưa tìm được bạn đang ở đâu. Thử lại |
| Rough location | Vị trí chỉ chính xác khoảng {x} m |
| No position | Chưa có vị trí |
| Wrong estimate | Sai vị trí |
| Old places | Tìm vị trí cho quán cũ · {x}/{y} |
| None in range | Không có quán nào trong {x} km |
| Left out | {n} quán chưa có vị trí nên không tính |
