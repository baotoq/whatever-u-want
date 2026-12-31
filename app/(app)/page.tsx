"use client";

import { CalendarDays, Dices, History, LocateFixed, Map, Search, Tag, Trash2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { OutingsNav } from "@/components/home/outings-nav";
import { CravingButtons } from "@/components/picker/craving-buttons";
import { AddPlaceButton } from "@/components/places/add-place-button";
import { searchId } from "@/components/places/filters";
import { PlaceList } from "@/components/places/place-list";
import { PasteButton } from "@/components/quick-add/paste-button";
import { NewPlacesLink } from "@/components/reviewers/new-places-link";
import { TodayCard } from "@/components/today/today-card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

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
        <PlaceList kind="food" pages={pages} />
      </Suspense>

      <div className="fixed bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
        <PasteButton />
        <AddPlaceButton kind="food" />
      </div>
    </div>
  );
}
