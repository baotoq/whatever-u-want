# HTTP API Contract: One-Tap Rating

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Session required, `no-store`. A partner can only write their own rating; there is no field for whose it is.

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `PUT /api/places/{id}/rating` | `{"value": "good"\|"ok"\|"bad", "pickId"?: "<uuid>"}` | `200 <place>` | `404`; `409` blacklisted; `422` unknown value, or the meal is not at this place |
| `DELETE /api/places/{id}/rating` | – | `200 <place>` | `404` |

| Where | Change |
|---|---|
| Every place object | `"ratings"` |
| `GET /api/today` | `yesterday` gains `placeId`, `ratings` and `canRate` |
| `POST /api/picks/{id}/not-gone` and its undo | gain `"ratings": [{"by", "value", "replaced"}]` |

Texts: 😋 Ngon · 😐 Tạm · 😖 Dở · Cả hai mê · "Cả hai đều thấy dở. Chê luôn?" with "Chê luôn".
