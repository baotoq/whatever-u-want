# HTTP API Contract: Meal Photos

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Every endpoint needs the session cookie and answers `Cache-Control: no-store`. Served by the existing catch-all route.

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `PUT /api/picks/{id}/photo` | `multipart/form-data`: `large`, `small` (JPEG) | `200 <photo>`; adds or replaces | `404` no such lock-in; `413 too_large`; `422 fields.large` or `fields.small` = `required`, `invalid` or `too_large`; `507 storage_full` |
| `DELETE /api/picks/{id}/photo` | – | `204` | `404` no lock-in or no photo |
| `GET /api/photos/{id}` | – | `200 image/jpeg` | `404` |
| `GET /api/photos/{id}?size=small` | – | `200 image/jpeg` | `404` |
| `GET /api/places/{id}/photos` | – | `200 {"items": [<photo>]}`, newest lock-in first | `404` no such place |

```json
{"id": "0194…", "pickId": "0193…", "day": "2026-12-22", "by": {"id": 2, "displayName": "Em"}}
```

- `GET /api/picks`: each entry gains `"photo": <photo> | null`. Nothing else changes.
- `DELETE /api/picks/{id}` also deletes the photo.
- Images are sent with `X-Content-Type-Options: nosniff`.
- Logs carry IDs and sizes, never image data.

## Texts

| Case | Text |
|---|---|
| Add, change, remove | Thêm ảnh · Đổi ảnh · Xoá ảnh |
| Sending | Đang gửi ảnh… |
| Failed | Gửi không được. Thử lại |
| Unreadable photo | Máy này không đọc được ảnh đó, chọn ảnh khác nhé |
| Lock-in gone | Lần chốt này đã bị xoá rồi |
| Full | Hết chỗ chứa ảnh rồi, xoá bớt ảnh cũ nhé |
| Remove prompt | Xoá ảnh này? Xoá rồi không lấy lại được. |
| Delete a lock-in with a photo | adds: Ảnh của lần này cũng bị xoá. |
| Image description | Ảnh món ở {tên quán}, {ngày} |
