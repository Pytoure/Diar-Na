"use client";
// Favoris : uniquement des identifiants dans le navigateur (les infos sont rechargées à jour depuis l'API).
import { useCallback, useSyncExternalStore } from "react";

const KEY = "diar:favoris";
const EVENT = "diar:favoris";
const EMPTY: string[] = [];
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: EMPTY };

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cache.raw) return cache.ids;
  let ids: string[] = EMPTY;
  try {
    const parsed = JSON.parse(raw || "[]");
    ids = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string" && /^[a-f\d]{24}$/.test(x)) : EMPTY;
  } catch {
    ids = EMPTY;
  }
  cache = { raw, ids };
  return ids;
}

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, 60)));
  } catch {
    /* stockage indisponible (navigation privée) */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage); // synchronisé entre onglets
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFavorites() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((id: string) => {
    const cur = read();
    const on = !cur.includes(id);
    write(on ? [id, ...cur] : cur.filter((x) => x !== id));
    return on;
  }, []);
  const remove = useCallback((id: string) => write(read().filter((x) => x !== id)), []);
  return { ids, has: (id: string) => ids.includes(id), toggle, remove };
}
