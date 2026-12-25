# Quickstart: Save a Place from the Share Button

1. `pnpm db:migrate`, `pnpm dev`. With an iPhone's user agent open "Dán link" with an empty clipboard, then "Lưu thẳng từ nút Chia sẻ".
2. "Chép khoá", then what the shortcut does:

   ```bash
   read -rs KEY && curl -s localhost:3000/api/share -H 'Content-Type: application/json' \
     -d "{\"key\":\"$KEY\",\"text\":\"https://www.google.com/maps/place/Lẩu+Bò/@10.7,106.6,15z\"}"
   ```

3. Automated: `pnpm go:test`, `pnpm test:e2e` (`e2e/share.spec.ts`).
4. After deploy, on a real iPhone: install the shortcut from the page, paste the key, share a TikTok video and a Google Maps place.
