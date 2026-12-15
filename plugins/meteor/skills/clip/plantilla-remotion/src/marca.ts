// Lo visual del video en un solo lugar. Llénalo con el kit de marca y, si el pedido nombra un estilo de autor, con lo
// que diga su guía (el estilo manda sobre lo genérico). No escribas colores ni letras sueltos en las escenas: léelos de aquí.

export const FPS = 30;

// vertical 1080x1920 (Reels, TikTok, Shorts) · horizontal 1920x1080 · cuadrado 1080x1080
export const FORMATO = { ancho: 1080, alto: 1920 };

export const MARCA = {
  fondo: "#0E0E10",
  texto: "#F5F5F2",
  acento: "#FF5A1F",
  // Familia que cargó fuentes.ts, con un respaldo del sistema.
  letra: "system-ui, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  peso: 800,
};

// En 1080x1920 las redes tapan arriba (cuenta, hora) y abajo (descripción, botones): el texto vive entre y=250 e y=1540.
export const ZONA_SEGURA = { arriba: 250, abajo: 380, lados: 90 };
