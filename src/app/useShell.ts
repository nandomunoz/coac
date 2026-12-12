import { useCallback, useState, type MouseEvent } from "react";
import { usePrivacyRoute } from "../dialogs/privacy/usePrivacyRoute";
import type { useProgramme } from "./useProgramme";

const loadPrint = () => import("../dialogs/print/PrintSchedule");
const loadAbout = () => import("../dialogs/about/AboutDialog");
const loadPrivacy = () => import("../dialogs/privacy/PrivacyDialog");
const loadFavorites = () => import("../dialogs/favorites/FavoritesDialog");
const loadGame = () => import("../dialogs/game/GameDialog");

export const HOME_URL = import.meta.env.BASE_URL;

/** Centra la tarjeta de la agrupación y le pasa el foco (para teclado y lector de pantalla). */
export function scrollToGroup(id: string) {
  const card = document.getElementById(id);
  if (!card) return;
  card.scrollIntoView({ block: "center" });
  card.focus({ preventScroll: true });
  // Marca el aterrizaje (el CSS cierra el anillo de foco sobre la tarjeta); se
  // quita al perder el foco o pasado un rato, nunca por `animationend`
  card.setAttribute("data-landed", "");
  const clear = () => card.removeAttribute("data-landed");
  card.addEventListener("blur", clear, { once: true });
  setTimeout(clear, 1500);
}

/** Tras un cambio de estado, espera a que React pinte antes de mover el scroll. */
export const afterPaint = (callback: () => void) =>
  requestAnimationFrame(() => requestAnimationFrame(callback));

/**
 * Lo que necesita la app y no depende del aspecto: volver a la
 * portada, ir a la agrupación en directo y abrir los modales de imprimir,
 * favoritas, «Quiénes somos» y privacidad. Los modales los pinta `<AppDialogs>`.
 */
export function useShell(p: ReturnType<typeof useProgramme>) {
  const [printOpen, setPrintOpen] = useState(false);
  // Con la red lenta el modal tarda en llegar: el botón avisa (aria-busy y un anillo) en vez de quedarse mudo
  const [printLoading, setPrintLoading] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const { privacyOpen, openPrivacy, closePrivacy } = usePrivacyRoute();
  const closePrint = useCallback(() => setPrintOpen(false), []);
  const closeAbout = useCallback(() => setAboutOpen(false), []);
  const closeFavorites = useCallback(() => setFavoritesOpen(false), []);
  const closeGame = useCallback(() => setGameOpen(false), []);

  // Botón «Hoy y mañana» del modal de imprimir (o las dos próximas). Al abrir van todas.
  const printSoon = (() => {
    const labelled = p.all.filter((s) => ["Hoy", "Mañana"].includes(p.dayLabel(s)));
    if (labelled.length > 0) return labelled.map((s) => s.date);
    const upcoming = p.all.filter((s) => s.status !== "past").slice(0, 2);
    return (upcoming.length > 0 ? upcoming : p.all.slice(-1)).map((s) => s.date);
  })();

  /** La portada es siempre la fase en curso: sin búsqueda ni día elegido, arriba del todo. */
  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    p.reset();
    window.scrollTo({ top: 0 });
  };

  /** Lleva a la agrupación en directo; si el programa muestra otra cosa, vuelve antes a hoy. */
  const goToLive = (event: MouseEvent<HTMLElement>) => {
    if (!p.live) return;
    event.preventDefault();
    const id = p.live.group.id;
    if (document.getElementById(id)) return scrollToGroup(id);
    p.reset();
    afterPaint(() => scrollToGroup(id));
  };

  /** Desde las favoritas: lleva a la tarjeta; si el programa no la enseña, vuelve antes a todo el programa. */
  const showGroup = (id: string) => {
    if (document.getElementById(id)) return scrollToGroup(id);
    p.reset();
    afterPaint(() => scrollToGroup(id));
  };

  return {
    goHome,
    goToLive,
    /** Props del botón «Imprime tu horario» (precarga el modal al acercarse). */
    printButton: {
      "aria-haspopup": "dialog" as const,
      onPointerEnter: loadPrint,
      onFocus: loadPrint,
      "aria-busy": printLoading || undefined,
      onClick: () => {
        setPrintLoading(true);
        // Ya cargado, la promesa se resuelve al instante y el aviso ni se ve
        void loadPrint().finally(() => setPrintLoading(false));
        setPrintOpen(true);
      },
    },
    /** Props del botón «Quiénes somos». */
    aboutButton: {
      "aria-haspopup": "dialog" as const,
      onPointerEnter: loadAbout,
      onFocus: loadAbout,
      onClick: () => setAboutOpen(true),
    },
    /** Props del botón del juego del pie («eres un jartible del Carnaval»). */
    gameButton: {
      "aria-haspopup": "dialog" as const,
      onPointerEnter: loadGame,
      onFocus: loadGame,
      onClick: () => setGameOpen(true),
    },
    /** Props del acceso «Favoritas». */
    favoritesButton: {
      "aria-haspopup": "dialog" as const,
      onPointerEnter: loadFavorites,
      onFocus: loadFavorites,
      onClick: () => setFavoritesOpen(true),
    },
    /** Props del enlace «Privacidad» (su `href` es `PRIVACY_HASH`). */
    privacyLink: { onPointerEnter: loadPrivacy, onFocus: loadPrivacy, onClick: openPrivacy },
    /** Estado de los modales, para `<AppDialogs>`. */
    dialogs: {
      print: {
        open: printOpen,
        sessions: p.all,
        soonDates: printSoon,
        dayLabel: p.dayLabel,
        onClose: closePrint,
      },
      about: { open: aboutOpen, onClose: closeAbout },
      game: { open: gameOpen, onClose: closeGame },
      favorites: {
        open: favoritesOpen,
        sessions: p.all,
        dayLabel: p.dayLabel,
        onClose: closeFavorites,
        onShowGroup: showGroup,
      },
      privacy: { open: privacyOpen, onOpen: openPrivacy, onClose: closePrivacy },
    },
  };
}

export type Shell = ReturnType<typeof useShell>;
