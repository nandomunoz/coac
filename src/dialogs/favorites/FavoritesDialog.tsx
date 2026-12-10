import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SEASON } from "../../config/season";
import { SITE } from "../../config/site";
import { favoriteViews, missingFavorites, type FavoriteView } from "../../domain/favorites";
import type { SessionView } from "../../domain/schedule";
import { formatSessionTitleDate } from "../../lib/dates";
import { removeFavorites, toggleFavorite, useFavorites } from "../../hooks/useFavorites";
import { pad2 } from "../../app/useProgramme";
import { PreviousNote } from "../../components/programme/PreviousNote";
import { BroadcastIcon, CalendarIcon, ChevronRightIcon, LiveIcon, StarIcon } from "../../components/ui/icons";
import { InfoDialog } from "../info/InfoDialog";
import "./FavoritesDialog.css";

/** La hora actual, segundo a segundo, mientras el modal está abierto. */
function useTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  return now;
}

/** `HH:mm` de un instante en la hora de Madrid (nunca la del navegador). */
const clock = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: SITE.timeZone,
});

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Cuánto falta para que salga: cifras a la vista (`aria-hidden`) y una frase, por minutos, para el lector. */
function Remaining({ ms }: { ms: number }) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const units = [
    ...(days > 0 ? [{ value: String(days), label: days === 1 ? "día" : "días" }] : []),
    { value: pad2(hours), label: "h" },
    { value: pad2(minutes), label: "min" },
    { value: pad2(seconds), label: "s" },
  ];
  return (
    <div className="coac-fav__countdown">
      <p className="coac-fav__countdown-label">Sale dentro de</p>
      <p className="coac-fav__digits" aria-hidden="true">
        {units.map(({ value, label }) => (
          <span key={label} className="coac-fav__digit">
            <strong>{value}</strong>
            {label}
          </span>
        ))}
      </p>
      <p className="coac-sr-only">
        Faltan {days > 0 && `${plural(days, "día", "días")}, `}
        {plural(hours, "hora", "horas")} y {plural(minutes, "minuto", "minutos")}.
      </p>
    </div>
  );
}

function FavoriteItem({
  view,
  label,
  nowMs,
  onShow,
  onRemove,
}: {
  view: FavoriteView;
  label: string;
  nowMs: number;
  onShow: (id: string) => void;
  onRemove: (view: FavoriteView) => void;
}) {
  const { group } = view.performance;
  const titleId = `fav-${group.id}`;
  const start = clock.format(view.startsAt);
  const end = clock.format(view.endsAt);
  return (
    <li className="coac-fav__item" data-status={view.status} data-ranking={group.ranking}>
      <article className="coac-fav__card" aria-labelledby={titleId}>
        <p className="coac-fav__when">
          <CalendarIcon />
          <span>
            {label && <strong className="coac-fav__day-label">{label} · </strong>}
            <time dateTime={view.startsAt.toISOString()}>
              {formatSessionTitleDate(view.session.date)}, {start}–{end}
            </time>{" "}
            aprox.
          </span>
        </p>
        <p className="coac-fav__badges">
          <span className="coac-app__badge" data-modalidad={group.modalidad}>
            {group.modalidad.charAt(0) + group.modalidad.slice(1).toLowerCase()}
          </span>
          <span className="coac-fav__city">{group.ciudad}</span>
          {/* El semáforo se ve en la franja de color, como en el programa; el texto, para lectores de pantalla */}
          {group.ranking === "top" && <span className="coac-sr-only">Imprescindible.</span>}
          {group.ranking === "ok" && <span className="coac-sr-only">Recomendada.</span>}
        </p>
        <h3 id={titleId} className="coac-fav__name">
          {group.nombre}
        </h3>
        <p className="coac-fav__author">{group.autor}</p>
        {group.previous && (
          <p className="coac-fav__previous">
            <PreviousNote previous={group.previous} className="coac-fav__previous-text" />
          </p>
        )}

        {view.status === "upcoming" && <Remaining ms={view.startsAt.getTime() - nowMs} />}
        {view.status === "live" && (
          <p className="coac-fav__live">
            <span className="coac-app__on-air">
              <BroadcastIcon inline /> Actuando ahora
            </span>
            <a
              className="coac-fav__live-link"
              href={SEASON.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <LiveIcon /> Ver el directo
              <span className="coac-sr-only"> (se abre en otra pestaña)</span>
            </a>
          </p>
        )}
        {view.status === "done" && <p className="coac-fav__done">Ya actuó</p>}

        <p className="coac-fav__actions">
          <button type="button" className="coac-fav__button" onClick={() => onShow(group.id)}>
            Ver en el programa
            <ChevronRightIcon />
          </button>
          <button type="button" className="coac-fav__button" data-quiet onClick={() => onRemove(view)}>
            <StarIcon />
            Quitar<span className="coac-sr-only"> {group.nombre} de favoritas</span>
          </button>
        </p>
      </article>
    </li>
  );
}

/**
 * Las favoritas: las agrupaciones que el usuario ha marcado con la estrella,
 * por orden de salida (la que actúa, las que faltan y, al final, las que ya
 * actuaron), con la cuenta atrás hasta su turno y todos sus datos. Se guardan
 * solo en este navegador (`useFavorites`).
 */
export default function FavoritesDialog({
  sessions,
  dayLabel,
  onClose,
  onShowGroup,
}: {
  sessions: SessionView[];
  dayLabel: (session: SessionView) => string;
  onClose: () => void;
  /** Lleva a la agrupación en el programa, ya cerrado el modal. */
  onShowGroup: (id: string) => void;
}) {
  const ids = useFavorites();
  const nowMs = useTick();
  const views = useMemo(
    () => favoriteViews(sessions, ids, new Date(nowMs), SEASON.minutesPerGroup),
    [sessions, ids, nowMs],
  );
  const missing = useMemo(() => missingFavorites(sessions, ids), [sessions, ids]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pending = useRef<string | null>(null);
  const [status, setStatus] = useState("");

  // «Ver en el programa»: se cierra el modal (con su salida) y después se lleva a la tarjeta
  const handleClose = useCallback(() => {
    onClose();
    const id = pending.current;
    pending.current = null;
    if (id) onShowGroup(id);
  }, [onClose, onShowGroup]);

  const show = (id: string) => {
    pending.current = id;
    dialogRef.current?.close();
  };

  // El botón pulsado desaparece con su tarjeta: el foco pasa a la lista, no a <body>
  const remove = (view: FavoriteView) => {
    toggleFavorite(view.performance.group.id);
    setStatus(`${view.performance.group.nombre}: quitada de favoritas.`);
    listRef.current?.focus({ preventScroll: true });
  };

  const upcoming = views.filter((view) => view.status !== "done").length;

  return (
    <InfoDialog title="Tus favoritas" titleId="favorites-title" onClose={handleClose} dialogRef={dialogRef}>
      <div className="coac-fav" ref={listRef} tabIndex={-1}>
        {views.length > 0 ? (
          <>
            <p className="coac-fav__intro">
              {plural(views.length, "agrupación guardada", "agrupaciones guardadas")}
              {upcoming > 0 && views.length !== upcoming && `, ${upcoming} por ver`}. Las horas son estimadas.
            </p>
            <ol className="coac-fav__list">
              {views.map((view) => (
                <FavoriteItem
                  key={view.performance.group.id}
                  view={view}
                  label={dayLabel(view.session)}
                  nowMs={nowMs}
                  onShow={show}
                  onRemove={remove}
                />
              ))}
            </ol>
          </>
        ) : (
          <div className="coac-fav__empty">
            <StarIcon />
            <p>Aún no tienes favoritas.</p>
            <p>
              Pulsa la estrella de una agrupación en el programa y aparecerá aquí, con lo que falta para
              verla.
            </p>
          </div>
        )}

        {missing.length > 0 && (
          <p className="coac-fav__missing">
            {missing.length === 1
              ? "Una de tus favoritas no canta en esta fase."
              : `${missing.length} de tus favoritas no cantan en esta fase.`}{" "}
            <button
              type="button"
              className="coac-fav__link"
              onClick={() => {
                removeFavorites(missing);
                setStatus("Quitadas las favoritas que no cantan en esta fase.");
              }}
            >
              {missing.length === 1 ? "Quitarla" : "Quitarlas"}
            </button>
          </p>
        )}

        <p className="coac-fav__note">
          Se guardan solo en este móvil u ordenador. No se envían a ningún sitio.
        </p>
        <p className="coac-sr-only" role="status">
          {status}
        </p>
      </div>
    </InfoDialog>
  );
}
