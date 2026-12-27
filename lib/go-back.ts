import { useRouter } from "next/navigation";

// TypeScript's DOM types do not include the Navigation API yet.
type HistoryList = { currentEntry: { index: number } | null; entries(): { url: string | null }[] };

function isAt(url: string | null, href: string) {
  if (!url) return false;
  const at = new URL(url);
  const wanted = new URL(href, at);
  return at.pathname === wanted.pathname && [...wanted.searchParams].every(([k, v]) => at.searchParams.get(k) === v);
}

// Going back to a page must not add it to the history again, or the next swipe
// back would return to the page that was just left.
export function useGoBack() {
  const router = useRouter();
  return (href: string) => {
    const { navigation } = window as { navigation?: HistoryList };
    const previous = navigation?.entries()[(navigation.currentEntry?.index ?? 0) - 1];
    if (previous && isAt(previous.url, href)) router.back();
    else router.replace(href);
  };
}
