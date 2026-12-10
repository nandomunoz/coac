import { useSyncExternalStore } from "react";
import { parseFavorites } from "../domain/favorites";

/** Clave del navegador con las agrupaciones favoritas (una lista de ids). */
export const FAVORITES_KEY = "coac-favorites";

const EMPTY: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
/** Lo último leído o escrito; sin almacenamiento (modo privado estricto) dura lo que la pestaña. */
let current: ReadonlySet<string> | null = null;

function read(): ReadonlySet<string> {
  if (current) return current;
  try {
    current = new Set(parseFavorites(window.localStorage.getItem(FAVORITES_KEY)));
  } catch {
    current = new Set();
  }
  return current;
}

function emit() {
  for (const listener of listeners) listener();
}

/** Otra pestaña cambió las favoritas: se vuelven a leer. */
function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== FAVORITES_KEY) return;
  current = null;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function save(next: ReadonlySet<string>) {
  current = next;
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next]));
  } catch {
    // Sin almacenamiento: las favoritas valen hasta cerrar la pestaña
  }
  emit();
}

/** Guarda o quita una favorita; devuelve si ha quedado guardada. */
export function toggleFavorite(id: string): boolean {
  const next = new Set(read());
  const saved = !next.delete(id);
  if (saved) next.add(id);
  save(next);
  return saved;
}

/** Quita varias favoritas de una vez (p. ej. las que no cantan en esta fase). */
export function removeFavorites(ids: readonly string[]) {
  const next = new Set(read());
  for (const id of ids) next.delete(id);
  save(next);
}

/**
 * Las agrupaciones favoritas, guardadas solo en este navegador. En el prerender
 * no hay ninguna: la estrella sale vacía y se rellena al montar la app.
 */
export function useFavorites(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
