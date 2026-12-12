import { useEffect, useRef, useState } from "react";
import { FallaLogo } from "../../components/ui/FallaLogo";
import { CloseIcon } from "../../components/ui/icons";
import { afterDialogExit } from "../../lib/motion";
import "../dialog-motion.css";
import "./GameDialog.css";

/** Street Cai, el juego de Nando Muñoz (se sirve desde su web). */
export const GAME_URL = "https://nandomunoz.com/streetcai/";

const PORTRAIT = "(orientation: portrait)";

/** Vertical u horizontal, y al día cuando se gira el móvil o cambia la ventana. */
function useOrientation() {
  const [portrait, setPortrait] = useState(() => window.matchMedia(PORTRAIT).matches);
  useEffect(() => {
    const query = window.matchMedia(PORTRAIT);
    const update = () => setPortrait(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return portrait ? "portrait" : "landscape";
}

/**
 * «Eres un jartible del Carnaval»: el juego a toda la pantalla, con un borde fino
 * y la X siempre a la vista. En vertical la barra va arriba; en horizontal, en
 * una columna a la derecha, para que el juego aproveche el alto. El iframe solo
 * se carga al abrir el modal. Escape (fuera del juego), la X y «Atrás» del
 * dialog nativo lo cierran.
 */
export default function GameDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const orientation = useOrientation();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    const close = () => afterDialogExit(dialog, () => onCloseRef.current());
    dialog.addEventListener("close", close);
    return () => dialog.removeEventListener("close", close);
  }, []);

  return (
    <dialog ref={dialogRef} className="coac-game" data-orientation={orientation} aria-labelledby="game-title">
      <div className="coac-game__bar">
        <FallaLogo className="coac-game__logo" />
        <h2 id="game-title" className="coac-game__title">
          Street Cai
        </h2>
        <button type="button" className="coac-game__close" onClick={() => dialogRef.current?.close()}>
          <CloseIcon />
          <span className="coac-sr-only">Cerrar el juego</span>
        </button>
      </div>
      <div className="coac-game__frame">
        <iframe
          ref={frameRef}
          className="coac-game__iframe"
          src={GAME_URL}
          title="Street Cai, el juego"
          allow="fullscreen; autoplay; gamepad"
          allowFullScreen
          referrerPolicy="strict-origin"
          // El teclado va al juego en cuanto carga
          onLoad={() => frameRef.current?.focus()}
        />
      </div>
    </dialog>
  );
}
