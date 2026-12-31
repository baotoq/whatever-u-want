"use client";

import { CalendarDays, Dices, History, LocateFixed, Map, Plus, Search, Tag, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { OutingsNav } from "@/components/home/outings-nav";
import { CravingButtons } from "@/components/picker/craving-buttons";
import { Filters, searchId } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { PasteButton } from "@/components/quick-add/paste-button";
import { NewPlacesLink } from "@/components/reviewers/new-places-link";
import { TodayCard } from "@/components/today/today-card";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/connectivity";
import { emptyFilters, filtersFromParams, filtersToParams, hasAnyFilter, type PlaceFilters } from "@/lib/filters";
import { useT } from "@/lib/i18n";
import { usePlaces } from "@/lib/offline-data";
import { refreshSnapshot } from "@/lib/snapshot";

const pages = [
  { href: "/map", name: "map", icon: Map },
  { href: "/tags", name: "tags", icon: Tag },
  { href: "/history", name: "history", icon: CalendarDays },
  { href: "/missed", name: "missed", icon: History },
  { href: "/removed", name: "removed", icon: Trash2 },
] as const;

function goToSearch() {
  const search = document.getElementById(searchId);
  search?.focus({ preventScroll: true });
  search?.scrollIntoView({ block: "start", behavior: "smooth" });
}

export default function PlacesPage() {
  const t = useT();
  const online = useOnline();
  return (
    <div className="flex flex-1 flex-col gap-3 pb-20">
      <TodayCard />
      <div className="grid grid-cols-2 gap-2">
        <Button asChild size="lg" variant="outline" className="col-span-2 h-12 text-base">
          <Link href="/pick">
            <Dices />
            {t.home.pick}
          </Link>
        </Button>
        <Button size="lg" variant="outline" className="h-12 text-base" onClick={goToSearch}>
          <Search />
          {t.home.choose}
        </Button>
        <Button asChild size="lg" variant="outline" className="h-12 text-base">
          <Link href="/nearby">
            <LocateFixed />
            {t.home.nearby}
          </Link>
        </Button>
      </div>
      <CravingButtons />
      <NewPlacesLink />
      <OutingsNav />
      <Suspense fallback={<p className="text-muted-foreground">{t.common.loading}</p>}>
        <PlaceList />
      </Suspense>

      <div className="fixed bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
        <PasteButton />
        {online ? (
          <Button asChild size="lg" className="h-12 rounded-full px-5 text-base shadow-lg">
            <Link href="/places/new">
              <Plus />
              {t.home.addPlace}
            </Link>
          </Button>
        ) : (
          <Button size="lg" disabled className="h-12 rounded-full px-5 text-base shadow-lg">
            <Plus />
            {t.home.addPlace}
          </Button>
        )}
      </div>
    </div>
  );
}

function PlaceList() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = filtersFromParams(searchParams);

  const places = usePlaces(filters);
  const loaded = places.isSuccess;
  useEffect(() => {
    if (loaded) void refreshSnapshot();
  }, [loaded]);

  const setFilters = (next: PlaceFilters) => {
    const qs = filtersToParams(next).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = hasAnyFilter(filters);

  return (
    <>
      <Filters value={filters} onChange={setFilters} />
      <nav className="flex gap-1.5">
        {pages.map(({ href, name, icon: Icon }) => (
          <Button key={href} asChild variant="outline" className="h-14 flex-auto flex-col rounded-3xl gap-1 px-1.5 text-xs">
            <Link href={href}>
              <Icon />
              {t.home[name]}
            </Link>
          </Button>
        ))}
      </nav>

      {places.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : places.data === undefined && places.unreachable ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">📵</p>
          <p className="font-medium">{t.offline.noData}</p>
        </div>
      ) : places.isError || places.data === undefined ? (
        <div className="flex flex-col items-start gap-2">
          <p>{t.home.listFailed}</p>
          <Button variant="outline" onClick={() => places.refetch()}>
            {t.common.retry}
          </Button>
        </div>
      ) : places.data.length === 0 && filtered ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-4xl">🤷</p>
          <p className="font-medium">{t.home.noMatch}</p>
          <Button variant="outline" onClick={() => setFilters(emptyFilters)}>
            {t.filters.clear}
          </Button>
        </div>
      ) : places.data.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">🍽️</p>
          <p className="font-medium">{t.home.empty}</p>
          <p className="text-sm text-muted-foreground">{t.home.emptyHint}</p>
        </div>
      ) : (
        <ul aria-label={t.home.list} className="flex flex-col gap-3">
          {places.data.map((place) => (
            <li key={place.id}>
              <PlaceCard place={place} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
