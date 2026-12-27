import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { lookupFailure } from "@/lib/maps-lookup";
import { queryKeys } from "@/lib/query-keys";

export type Reviewer = { id: string; handle: string; addedBy: string };
export type Reviewers = { items: Reviewer[]; thisWeek: string | null };

export const suggestedReviewers: { handle: string; about: string }[] = [
  { handle: "ansapsaigon", about: "Sài Gòn, nhà hàng và quán núp hẻm" },
  { handle: "tinhtungtangvn", about: "Sài Gòn, hay đi quán mới mở" },
  { handle: "trongtamdalat", about: "Đà Lạt, quán ăn trong trung tâm" },
];

export const profileHref = (handle: string) => `https://www.tiktok.com/@${handle}`;

export function useReviewers(enabled = true) {
  return useQuery({
    queryKey: queryKeys.reviewers,
    queryFn: () => api<Reviewers>("/api/reviewers"),
    enabled,
  });
}

const problems: Record<string, string> = {
  not_a_profile: "Chưa đúng. Dán link kênh TikTok, hoặc gõ tên có dạng @tenkenh.",
  unreachable: "TikTok không trả lời, thử lại hoặc gõ thẳng @tenkenh nhé.",
  exists: "Người này có trong danh sách rồi.",
  too_many: "Nhiều quá rồi, bỏ bớt một người rồi thêm nhé.",
};

export function addProblem(e: unknown) {
  if (e instanceof ApiError && e.code === "validation_failed") return problems[e.fields.text] ?? "Chưa thêm được.";
  return lookupFailure(e);
}
