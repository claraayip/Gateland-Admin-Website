import { iuranPosts as basePosts } from "@/lib/data";

export const iuranPosts = basePosts;

export function formatPeriodNow(): string {
  return new Date().toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
}
