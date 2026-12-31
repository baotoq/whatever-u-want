"use client";

import { AttributionControl, Map as MapLibre, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { useT } from "@/lib/i18n";
import { type Kind } from "@/lib/kinds";
import { boundsOf, groupPins, roomForLabels, type Group, type PlacedPlace } from "@/lib/map";
import { distanceBetween } from "@/lib/nearby";
import { cn } from "@/lib/utils";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const styleUrl = "https://tiles.openfreemap.org/styles/positron";
const fit = { padding: { top: 48, right: 56, bottom: 56, left: 56 }, maxZoom: 15 };
const sameSpotMetres = 30;

type View = { key: string; center: [number, number]; zoom: number };

// Coming back from a place finds the map where it was left.
let lastView: View | null = null;

type PlacesMapProps = {
  kind: Kind;
  places: PlacedPlace[];
  selected: string[];
  onSelect: (ids: string[]) => void;
  onFail: () => void;
};

export default function PlacesMap({ kind, places, selected, onSelect, onFail }: PlacesMapProps) {
  const t = useT(kind);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const shownKey = useRef("");
  const key = places
    .map((p) => p.pinId)
    .sort()
    .join();

  const latest = useRef({ key, places, onSelect, onFail, t });
  useEffect(() => {
    latest.current = { key, places, onSelect, onFail, t };
  });

  useEffect(() => {
    const { key, places, t } = latest.current;
    const view = lastView?.key === key ? lastView : null;
    let created: MapLibre;
    try {
      created = new MapLibre({
        container: container.current!,
        style: styleUrl,
        ...(view
          ? { center: view.center, zoom: view.zoom }
          : { bounds: boundsOf(places.map((p) => p.position)), fitBoundsOptions: fit }),
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        locale: {
          "Map.Title": t.home.map,
          "NavigationControl.ZoomIn": t.map.zoomIn,
          "NavigationControl.ZoomOut": t.map.zoomOut,
          "AttributionControl.ToggleAttribution": t.map.attribution,
        },
      });
    } catch {
      latest.current.onFail();
      return;
    }
    created.touchZoomRotate.disableRotation();
    created.keyboard.disableRotation();
    created.addControl(new NavigationControl({ showCompass: false }), "top-right");
    created.addControl(new AttributionControl({ compact: true }), "top-left");

    let styled = false;
    created.on("style.load", () => {
      styled = true;
    });
    created.on("error", () => {
      if (!styled) latest.current.onFail();
    });
    created.on("click", () => latest.current.onSelect([]));
    created.on("moveend", () => {
      const { lng, lat } = created.getCenter();
      lastView = { key: latest.current.key, center: [lng, lat], zoom: created.getZoom() };
    });
    shownKey.current = key;
    map.current = created;
    return () => {
      map.current = null;
      created.remove();
    };
  }, []);

  useEffect(() => {
    const current = map.current;
    if (!current || shownKey.current === key) return;
    shownKey.current = key;
    current.fitBounds(boundsOf(latest.current.places.map((p) => p.position)), fit);
  }, [key]);

  useEffect(() => {
    const current = map.current;
    if (!current) return;
    let markers: Marker[] = [];

    function open(group: Group) {
      const ids = group.places.map((p) => p.pinId);
      const spread = Math.max(...group.places.map((p) => distanceBetween(group.center, p.position)));
      if (spread > sameSpotMetres) {
        select([]);
        current!.fitBounds(boundsOf(group.places.map((p) => p.position)), { ...fit, maxZoom: 18 });
        return;
      }
      select(ids);
      // The cards cover the lower part of the map, so a pin there moves up into view.
      const middle = current!.getContainer().clientHeight / 2;
      const below = current!.project(group.center).y - middle;
      if (below > 0) current!.panBy([0, below]);
    }
    const select = (ids: string[]) => latest.current.onSelect(ids);

    function draw() {
      markers.forEach((m) => m.remove());
      const groups = groupPins(places, (p) => current!.project(p));
      const pins = groups.map((group) => pinFor(group, group.places.some((p) => selected.includes(p.pinId)), t, () => open(group)));
      markers = groups.map((group, i) => new Marker({ element: pins[i].element }).setLngLat(group.center).addTo(current!));
      const room = roomForLabels(groups.map((group, i) => ({ at: group.at, width: pins[i].label.offsetWidth })));
      pins.forEach(({ label }, i) => label.classList.toggle("invisible", !room[i]));
    }

    draw();
    current.on("zoomend", draw);
    return () => {
      current.off("zoomend", draw);
      markers.forEach((m) => m.remove());
    };
  }, [places, selected, t]);

  return <div ref={container} className="size-full [&_.maplibregl-ctrl-attrib]:text-[10px]" />;
}

function pinName({ name, area, branches = [] }: PlacedPlace) {
  return branches.length > 0 && area ? `${name}, ${area}` : name;
}

function pinFor(group: Group, active: boolean, t: ReturnType<typeof useT>, onOpen: () => void) {
  const [place] = group.places;
  const many = group.places.length > 1;
  const rough = !many && !place.position.exact;
  const rejected = group.places.every((p) => p.status === "blacklisted");

  const element = document.createElement("button");
  element.type = "button";
  element.className = cn("flex size-11 cursor-pointer items-center justify-center", active ? "z-10" : "");
  element.setAttribute("aria-label", many ? t.map.group(group.places.length) : rough ? t.map.roughPin(pinName(place)) : pinName(place));
  element.setAttribute("aria-pressed", String(active));
  element.addEventListener("click", (e) => {
    e.stopPropagation();
    onOpen();
  });

  const dot = document.createElement("span");
  dot.className = cn(
    "flex size-7 items-center justify-center rounded-full border-2 text-xs font-semibold shadow-md",
    rejected ? "border-background bg-destructive text-white" : "border-background bg-primary text-primary-foreground",
    rough && "border-dashed bg-background text-foreground",
    rough && (rejected ? "border-destructive" : "border-primary"),
    active && "ring-4 ring-primary/30",
  );
  dot.textContent = many ? String(group.places.length) : place.regular && !rejected ? "⭐" : "";
  element.append(dot);

  const label = document.createElement("span");
  label.className =
    "pointer-events-none absolute top-9 left-1/2 max-w-36 -translate-x-1/2 truncate rounded-full bg-background/90 px-1.5 text-xs leading-5 font-medium text-foreground";
  label.textContent = many ? "" : pinName(place);
  element.append(label);
  return { element, label };
}
