// Sube un archivo de tu computador a la Mediateca de tu cuenta de Meteor (POST /workspaces/{id}/assets) y, si es el
// video terminado, lo deja en «Mis videos» de Meteor Studio (POST /studio/projects/import). Con la API key de
// METEOR_API_KEY (permiso files:write). Hasta 25 MB. No gasta Energía.
//
//   node subir-a-meteor.mjs <archivo> [--nombre "reel-lanzamiento.mp4"] [--carpeta <folder_id>]
//        [--studio "Título del proyecto"] [--receta <clave>] [--estilo <clave>] [--formato 9:16|1:1|16:9] [--notas "…"]
//
// Sin --studio solo sube (sirve para fuentes, logos, texturas de un estilo de autor). Con --studio, además crea el
// proyecto en Studio con ese título; la duración y el formato salen del video si no los pasas.
// Imprime un JSON con asset_id, url y, con --studio, el proyecto.
//
// OJO: lo que entra a la Mediateca queda con un enlace público que no vence. No subas nada privado.
// Por qué un script y no el conector: el conector solo recibe archivos por URL pública o en base64 dentro de la
// llamada (hasta 15 MB, y sin fuentes), y un video no cabe en la respuesta de Claude. El script manda los bytes directo.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { BASE, datos, elWorkspace, errorDe, laKey } from "./meteor-api.mjs";

const args = process.argv.slice(2);
const CON_VALOR = ["--nombre", "--carpeta", "--studio", "--receta", "--estilo", "--formato", "--notas"];
const val = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const ARCHIVO = args.find((a, i) => !a.startsWith("--") && !CON_VALOR.includes(args[i - 1]));
if (!ARCHIVO) {
  console.error('uso: node subir-a-meteor.mjs <archivo> [--nombre "nombre.mp4"] [--carpeta <folder_id>] [--studio "Título"] [--receta clave] [--estilo clave] [--formato 9:16] [--notas "…"]');
  process.exit(2);
}
const TOPE = 25 * 1024 * 1024;
const peso = statSync(ARCHIVO).size;
if (peso > TOPE) {
  console.error(`${ARCHIVO} pesa ${(peso / 1024 / 1024).toFixed(1)} MB y la Mediateca acepta hasta 25 MB. Vuelve a exportar con más CRF (18 → 23).`);
  process.exit(4);
}
const TIPOS = {
  ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".m4v": "video/mp4",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".ogg": "audio/ogg",
  ".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2",
  ".pdf": "application/pdf", ".json": "application/json",
};
const ext = path.extname(ARCHIVO).toLowerCase();
const tipo = TIPOS[ext] ?? "application/octet-stream";
const nombre = val("--nombre") ?? path.basename(ARCHIVO);
const STUDIO = val("--studio");
if (STUDIO !== undefined && !tipo.startsWith("video/")) throw new Error("--studio es para un video (mp4, mov, webm o m4v).");
if (STUDIO !== undefined && (!STUDIO.trim() || STUDIO.length > 120)) throw new Error("El título de --studio va de 1 a 120 caracteres.");
const FORMATO = val("--formato");
if (FORMATO && !["9:16", "1:1", "16:9"].includes(FORMATO)) throw new Error("--formato es 9:16, 1:1 o 16:9.");
for (const [k, re] of [["--receta", /^[a-z0-9_]{2,60}$/], ["--estilo", /^[a-z0-9_-]{2,60}$/]]) {
  if (val(k) !== undefined && !re.test(val(k))) throw new Error(`${k} es una clave: minúsculas, números y guion bajo (2 a 60).`);
}

const key = laKey();
const ws = await elWorkspace(key);
const bytes = readFileSync(ARCHIVO);
const form = new FormData();
form.append("file", new Blob([bytes], { type: tipo }), nombre);
form.append("name", nombre);
if (val("--carpeta")) form.append("folder_id", val("--carpeta"));

const r = await fetch(`${BASE}/workspaces/${ws.id}/assets`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
if (!r.ok) throw await errorDe(r, "La Mediateca no recibió el archivo");
const asset = await datos(r);
if (!asset?.id || !asset?.url) throw new Error(`La Mediateca respondió sin id o sin url: ${JSON.stringify(asset).slice(0, 400)}`);
const sale = { asset_id: asset.id, url: asset.url, name: asset.name ?? nombre, mime_type: tipo, mb: +(peso / 1024 / 1024).toFixed(2), workspace_id: ws.id };

if (STUDIO !== undefined) {
  // Duración y formato desde el video, si no vienen.
  const info = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", ARCHIVO], { encoding: "utf8" });
  let duracion;
  let formato = FORMATO;
  try {
    const j = JSON.parse(info.stdout);
    duracion = Number(j.format?.duration) || undefined;
    const { width: w, height: h } = j.streams?.[0] ?? {};
    if (!formato && w && h) formato = Math.abs(w / h - 1) < 0.05 ? "1:1" : w > h ? "16:9" : "9:16";
  } catch {}
  const cuerpo = {
    asset_id: asset.id,
    title: STUDIO.trim(),
    ...(val("--receta") ? { recipe_key: val("--receta") } : {}),
    ...(val("--estilo") ? { style_key: val("--estilo") } : {}),
    ...(val("--notas") ? { notes: val("--notas").slice(0, 2000) } : {}),
    ...(formato ? { format: formato } : {}),
    ...(duracion ? { duration_s: Math.min(3600, Math.max(0.1, +duracion.toFixed(2))) } : {}),
  };
  const llave = `clip-studio-${createHash("sha256").update(JSON.stringify(cuerpo)).digest("hex").slice(0, 40)}`;
  const p = await fetch(`${BASE}/studio/projects/import`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": llave },
    body: JSON.stringify(cuerpo),
  });
  if (!p.ok) {
    const e = await errorDe(p, "El video quedó en la Mediateca, pero Studio no lo recibió");
    console.log(JSON.stringify(sale, null, 2));
    throw new Error(`${e.message}\nPara reintentar sin volver a subirlo: el asset_id es ${asset.id}.`);
  }
  sale.studio = await datos(p);
}
console.log(JSON.stringify(sale, null, 2));
