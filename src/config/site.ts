// Constantes del sitio que no dependen de la fase/temporada (ver `season.ts`
// para lo que sí cambia en cada fase).
export const SITE = {
  url: "https://coac.com.es/",
  name: "¿Quién canta hoy en el COAC?",
  venue: "Gran Teatro Falla",
  venueStreet: "Plaza de Fragela, s/n",
  venuePostalCode: "11003",
  city: "Cádiz",
  // Autor en X (el mismo del pie); va en `twitter:creator` de la tarjeta de X.
  authorX: "@soynandomunoz",
  // Las sesiones se miden siempre en hora de Cádiz, sea cual sea la zona del
  // navegador o de la máquina que hace el build.
  timeZone: "Europe/Madrid",
} as const;

/**
 * Cloudflare Web Analytics: cuenta visitas sin cookies ni nada guardado en el
 * navegador. El token es público (va en el HTML). Lo mete `vite-plugin-seo.ts` solo en
 * el build de producción. `spa: false` evita que abrir `#privacidad` cuente como otra visita.
 * Si cambia, revisa la página de privacidad y `PRIVACY_VERSION`.
 */
export const ANALYTICS = {
  src: "https://static.cloudflareinsights.com/beacon.min.js",
  beacon: { token: "149b40ba71c84ee2b5ae4bf952ceee79", spa: false },
} as const;

/**
 * Correo para que los autores pidan retirar o corregir su nombre (RGPD). Mejor
 * un alias exclusivo de la web. Mientras esté vacío, los textos remiten a X y a
 * GitHub; al rellenarlo, aparece solo en la privacidad y en «Quiénes somos».
 */
export const CONTACT_EMAIL: string = "";
