# UI Contract: Unsaved Text Is Not Lost

No API change.

| Where | Text | Does |
|---|---|---|
| Question "Thoát mà chưa lưu?" | "Ở lại sửa tiếp" (has the focus) | Closes the question |
| | "Thoát, không lưu" | Drops the draft and repeats the tap |
| Message after a swipe, 10 s | "Sửa tiếp" | Opens the form |
| Line at the top of the form | "Bỏ phần này" | Shows what is saved; "Hoàn tác" takes it back |

For other parts of the app: a button that leaves the page and is not a link carries `data-leaves`. A link needs nothing; one with
`target="_blank"` is not asked about.
