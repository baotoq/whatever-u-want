# Data Model: What Are You Craving?

No table changes. `internal/tiktoklink/cravings.json`, one entry per craving:

| Field | Meaning |
|---|---|
| `craving` | The name used in the API and the address |
| `words` | Words and phrases that fit |
| `not` | Longer phrases in which a word does not count |

| `craving` | Button |
|---|---|
| `soup`, `rice`, `light`, `hearty` | Món nước, Cơm, Ăn nhẹ, Ăn cho đã |
| `grill`, `seafood`, `japanese`, `korean` | Đồ nướng, Hải sản, Đồ Nhật, Đồ Hàn |
| `spicy`, `vegetarian`, `sweet`, `coffee` | Đồ cay, Đồ chay, Đồ ngọt, Cà phê |

The list in `lib/cravings.ts` has the same names, their emoji and their order.
