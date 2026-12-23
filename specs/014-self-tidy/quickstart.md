# Quickstart: The App Tidies Up by Itself

1. `pnpm db:migrate`, `pnpm dev`.
2. Save "Lẩu Bò Cô Ba" with the note "12 Lê Lợi, Quận 1": tag "lẩu", area "Quận 1", and a line saying the app filled them in.
3. Remove the tag, save, edit the note: the tag stays away.
4. Automated: `pnpm go:test`, `pnpm test:e2e`.
5. After deploy: open the list; older places have gained tags and areas. Look through them once for wrong ones.
