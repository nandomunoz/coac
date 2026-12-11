import { describe, expect, it } from "vitest";
import { buildSchedule } from "./schedule";
import { favoriteViews, missingFavorites, parseFavorites } from "./favorites";
import type { Group, ScheduleConfig, SessionsData } from "../types";

const config: ScheduleConfig = {
  sessionStartTime: "20:00",
  sessionEndTime: "09:00",
  minutesPerGroup: 30,
  timeZone: "Europe/Madrid",
};

const group = (id: string): Group => ({
  id,
  ranking: "ok",
  modalidad: "COMPARSA",
  nombre: `Agrupación ${id}`,
  autor: `Autor ${id}`,
  ciudad: "Cádiz",
  previous: null,
});

const sessions: SessionsData = {
  "10/01/2027": [group("a"), group("b"), group("c")],
  "11/01/2027": [group("d"), group("e")],
};

/** Todas las sesiones, como las da `useProgramme` (hoy, próximas y celebradas). */
const viewsAt = (iso: string, ids: string[]) => {
  const now = new Date(iso);
  const schedule = buildSchedule(sessions, now, config);
  const all = [...(schedule.present ? [schedule.present] : []), ...schedule.future, ...schedule.past];
  return favoriteViews(all, new Set(ids), now, config.minutesPerGroup);
};

describe("favoriteViews", () => {
  it("calcula la hora estimada de cada favorita (hora de Madrid)", () => {
    const [view] = viewsAt("2027-01-01T12:00:00Z", ["c"]);
    // 20:00 + 2 × 30 min = 21:00 en Madrid (UTC+1 en invierno)
    expect(view.startsAt.toISOString()).toBe("2027-01-10T20:00:00.000Z");
    expect(view.endsAt.toISOString()).toBe("2027-01-10T20:30:00.000Z");
    expect(view.status).toBe("upcoming");
  });

  it("pone primero la que actúa, luego las que faltan y al final las que ya actuaron", () => {
    // 10/01 a las 20:40 de Madrid: «a» ya actuó, «b» está actuando
    const views = viewsAt("2027-01-10T19:40:00Z", ["e", "a", "b", "c"]);
    expect(views.map((v) => [v.performance.group.id, v.status])).toEqual([
      ["b", "live"],
      ["c", "upcoming"],
      ["e", "upcoming"],
      ["a", "done"],
    ]);
  });

  it("ignora las agrupaciones que no son favoritas", () => {
    expect(viewsAt("2027-01-01T12:00:00Z", [])).toEqual([]);
  });
});

describe("missingFavorites", () => {
  it("devuelve las favoritas que no cantan en esta fase", () => {
    const schedule = buildSchedule(sessions, new Date("2027-01-01T12:00:00Z"), config);
    expect(missingFavorites(schedule.future, new Set(["a", "zz"]))).toEqual(["zz"]);
  });
});

describe("parseFavorites", () => {
  it("lee una lista de ids y descarta lo demás", () => {
    expect(parseFavorites('["a", 3, "b"]')).toEqual(["a", "b"]);
    expect(parseFavorites("{roto")).toEqual([]);
    expect(parseFavorites('{"a": 1}')).toEqual([]);
    expect(parseFavorites(null)).toEqual([]);
  });
});
