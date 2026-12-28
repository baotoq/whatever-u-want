# Quickstart: Unsaved Text Is Not Lost

1. `pnpm dev`. Change the note of a place, tap the arrow: the question. Stay: the text is there.
2. Go back with the browser: "Sửa tiếp" brings the text back.
3. Reload in the middle of a form: the text is there, with "Bỏ phần này".
4. Automated: `pnpm test:e2e` (`e2e/unsaved.spec.ts`).
5. On an iPhone, installed: step 2 with a swipe; also close the app and open the form again.
