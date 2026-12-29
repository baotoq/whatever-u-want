# Quickstart: Branches of a Place

1. `pnpm dev`. Edit a place → "Thêm chi nhánh", paste a Maps link in another district: its area is filled in. Save.
2. The page of the place lists both; each opens its own link.
3. "Lọc" by the second district: the place is there. "Bản đồ": two pins.
4. Lock it in: "Mở Google Maps" asks which branch.
5. Automated: `pnpm go:test`, `pnpm test:e2e` (`e2e/branches.spec.ts`).
