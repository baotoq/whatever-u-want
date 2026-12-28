# UI Contract: The Save Button Stays on the Screen

No API change. `SaveBar` wraps what belongs to saving and is the last element of its form:

| Content | When |
|---|---|
| The reason for a failed save, as an alert | After saving failed |
| The button | Always; "Đang lưu…" and disabled while saving, disabled without a connection |
| "Cần có mạng…" | Without a connection |

With the keyboard open the bar carries `data-keyboard` and is a little lower.
