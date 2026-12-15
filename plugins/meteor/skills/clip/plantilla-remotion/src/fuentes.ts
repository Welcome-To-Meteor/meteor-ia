import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

/**
 * Carga una fuente que está en public/ (p. ej. "fuentes/MiLetra-Bold.ttf") y frena el render hasta que esté lista.
 * Si no carga, el render FALLA con el motivo: es mejor que un video con la letra equivocada.
 * Llámala en el nivel superior de un módulo (fuera de los componentes), una vez por archivo y peso:
 *
 *   cargarFuente("MiLetra", "fuentes/MiLetra-Bold.ttf", "700");
 *
 * Otra opción, sin archivos: `npm i @fontsource/<familia>` e `import "@fontsource/<familia>/700.css"`.
 */
export function cargarFuente(familia: string, archivo: string, peso = "400", estilo = "normal"): void {
  if (typeof document === "undefined") return;
  const espera = delayRender(`Fuente ${familia} ${peso}`);
  new FontFace(familia, `url('${staticFile(archivo)}')`, { weight: peso, style: estilo })
    .load()
    .then((cargada) => {
      document.fonts.add(cargada);
      continueRender(espera);
    })
    .catch((e) => cancelRender(new Error(`No cargó la fuente ${familia} (${archivo}): ${e}`)));
}
