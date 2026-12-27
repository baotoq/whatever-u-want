import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { Messages } from "@/lib/messages";
import { lookupFailure } from "@/lib/maps-lookup";
import { queryKeys } from "@/lib/query-keys";

export type Reviewer = { id: string; handle: string; addedBy: string };
export type Reviewers = { items: Reviewer[]; thisWeek: string | null };

export const suggestedReviewers = ["ansapsaigon", "tinhtungtangvn", "trongtamdalat"] as const;

export const profileHref = (handle: string) => `https://www.tiktok.com/@${handle}`;

export function useReviewers(enabled = true) {
  return useQuery({
    queryKey: queryKeys.reviewers,
    queryFn: () => api<Reviewers>("/api/reviewers"),
    enabled,
  });
}

export function addProblem(t: Messages, e: unknown) {
  if (e instanceof ApiError && e.code === "validation_failed") return t.reviewers.problems[e.fields.text] ?? t.reviewers.addFailed;
  return lookupFailure(t, e);
}
