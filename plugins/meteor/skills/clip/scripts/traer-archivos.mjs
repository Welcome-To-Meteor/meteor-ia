// Baja a tu proyecto los archivos de un estilo de autor o del kit de marca de Meteor (fuentes, logos, texturas,
// audios), para usarlos en el video sin depender de la red al renderizar.
//
//   node traer-archivos.mjs <respuesta.json> <carpeta>
//
// <respuesta.json>: lo que respondió Meteor al leer el estilo (StudioStylesController_get) o el kit de marca
// (WorkspaceBusinessController_brandKit), guardado tal cual. Si trae `files` (un estilo), baja cada uno con su nombre;
// si no, busca en todo el JSON las URLs https de archivos (imágenes, fuentes, audio, video) y las baja.
// Escribe <carpeta>/archivos.json con { nombre, archivo, kind, purpose, url } de cada uno.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const [entrada, carpeta] = process.argv.slice(2);
if (!entrada || !carpeta) {
  console.error("uso: node traer-archivos.mjs <respuesta.json> <carpeta>");
  process.exit(2);
}
let datos = JSON.parse(readFileSync(entrada, "utf8"));
datos = datos?.data && typeof datos.data === "object" && !Array.isArray(datos.data) ? datos.data : datos;

const EXT = /\.(png|jpe?g|webp|gif|svg|ttf|otf|woff2?|mp3|wav|m4a|ogg|mp4|mov|webm|json|lottie)(\?|$)/i;
let lista = [];
if (Array.isArray(datos.files)) {
  lista = datos.files.map((f) => ({ nombre: f.name, url: f.url, kind: f.kind ?? "other", purpose: f.purpose ?? null }));
} else {
  const vistas = new Set();
  const andar = (x, clave) => {
    if (typeof x === "string" && /^https:\/\//i.test(x) && EXT.test(new URL(x).pathname) && !vistas.has(x)) {
      vistas.add(x);
      lista.push({ nombre: null, url: x, kind: /logo/i.test(clave ?? "") ? "logo" : "other", purpose: clave ?? null });
    } else if (Array.isArray(x)) x.forEach((y) => andar(y, clave));
    else if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) andar(y, k);
  };
  andar(datos);
}
if (!lista.length) {
  console.log("No hay archivos para bajar.");
  process.exit(0);
}

mkdirSync(carpeta, { recursive: true });
const limpio = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "");
const salen = [];
for (const [i, f] of lista.entries()) {
  if (!/^https:\/\//i.test(f.url ?? "")) {
    console.warn(`AVISO: salto «${f.nombre ?? f.url}»: no es una URL https.`);
    continue;
  }
  const base = path.basename(new URL(f.url).pathname);
  let nombre = limpio(f.nombre || base) || `archivo-${i + 1}`;
  if (!path.extname(nombre) && path.extname(base)) nombre += path.extname(base);
  const destino = path.join(carpeta, nombre);
  if (!existsSync(destino)) {
    const r = await fetch(f.url);
    if (!r.ok) {
      console.warn(`AVISO: no pude bajar ${f.url}: HTTP ${r.status}`);
      continue;
    }
    writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
  }
  salen.push({ nombre: f.nombre ?? nombre, archivo: nombre, kind: f.kind, purpose: f.purpose, url: f.url });
  console.log(`  ${nombre}  (${f.kind}${f.purpose ? `: ${f.purpose}` : ""})`);
}
writeFileSync(path.join(carpeta, "archivos.json"), JSON.stringify(salen, null, 1));
console.log(`${salen.length} archivos en ${carpeta}`);
