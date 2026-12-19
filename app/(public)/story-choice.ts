"use client";
import { useSyncExternalStore } from "react";
import { films, storyData, type Story } from "@/lib/films";
import { measure } from "@/lib/client";
function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("reel-example", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("reel-example", update);
  };
}
export function useStory() {
  const slug = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(location.search).get("story"),
    () => null,
  );
  return films.find((f) => f.slug === slug);
}
export function choose(f: Story) {
  if (new URLSearchParams(location.search).get("story") === f.slug) return;
  measure("story_selected");
  const url = new URL(location.href);
  url.searchParams.set("story", f.slug);
  history.pushState(null, "", url);
  window.dispatchEvent(new Event("reel-example"));
}

export function useFilm() {
  return useStory() ?? films[0];
}
export function useStartPath(fallback = "/studio") {
  const selected = useStory();
  return selected ? storyData(selected, false).template : fallback;
}
