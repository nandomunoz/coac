import type { PerformanceView, SessionView } from "./schedule";

/** En qué punto está una favorita según la hora estimada. */
export type FavoriteStatus = "live" | "upcoming" | "done";

export interface FavoriteView {
  session: SessionView;
  performance: PerformanceView;
  /** Instante estimado en que sale a escena. */
  startsAt: Date;
  /** Instante estimado en que termina su turno (actuación y montaje). */
  endsAt: Date;
  status: FavoriteStatus;
}

const STATUS_ORDER: Record<FavoriteStatus, number> = { live: 0, upcoming: 1, done: 2 };

/**
 * Las agrupaciones favoritas (`ids`) que cantan en `sessions`, con la hora
 * estimada de su turno y su estado en `now`: primero la que está actuando,
 * luego las que faltan (la más cercana antes) y, al final, las que ya actuaron.
 */
export function favoriteViews(
  sessions: readonly SessionView[],
  ids: ReadonlySet<string>,
  now: Date,
  minutesPerGroup: number,
): FavoriteView[] {
  const views: FavoriteView[] = [];
  for (const session of sessions) {
    session.performances.forEach((performance, index) => {
      if (!ids.has(performance.group.id)) return;
      const startsAt = new Date(session.startsAt.getTime() + index * minutesPerGroup * 60000);
      const endsAt = new Date(startsAt.getTime() + minutesPerGroup * 60000);
      const status: FavoriteStatus = now < startsAt ? "upcoming" : now < endsAt ? "live" : "done";
      views.push({ session, performance, startsAt, endsAt, status });
    });
  }
  return views.sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.startsAt.getTime() - b.startsAt.getTime(),
  );
}

/** Las favoritas guardadas que no cantan en esta fase (eliminadas, o de otro año). */
export function missingFavorites(sessions: readonly SessionView[], ids: ReadonlySet<string>): string[] {
  const present = new Set(sessions.flatMap((session) => session.performances.map((p) => p.group.id)));
  return [...ids].filter((id) => !present.has(id));
}

/** Lo guardado en el navegador: una lista de ids. Cualquier otra cosa vale como lista vacía. */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}
