# UI Contract: Chosen Tags Stay

No API change. The tag field of the form:

| Element | Accessible name | Does |
|---|---|---|
| Chosen tag | its text | nothing |
| x on it | "Bỏ tag {tên}" | takes it off, shows the message |
| Tag to choose from | its name | adds it |
| Text field | "Tag" | Enter or a comma adds what is typed; the delete key edits only |
| Message | "Đã bỏ tag "{tên}"" with "Hoàn tác" | puts it back where it was |
