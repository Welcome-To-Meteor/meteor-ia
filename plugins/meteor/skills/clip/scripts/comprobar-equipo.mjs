// Comprueba que tu computador puede hacer videos con Clip: Node 22+, ffmpeg y ffprobe, npm con red, espacio, memoria,
// y si hay una API key de Meteor para subir archivos. No instala nada ni cambia nada.
//
//   node comprobar-equipo.mjs
//
// Sale con código 0 si lo obligatorio está; 1 si falta algo obligatorio.
import { spawnSync } from "node:child_process";
import { statfsSync } from "node:fs";
import os from "node:os";
import { buscarKey } from "./meteor-api.mjs";

const SO = process.platform; // win32 | darwin | linux
const filas = [];
let falta = false;
const fila = (estado, que, detalle, arreglo = "") => {
  filas.push({ estado, que, detalle, arreglo });
  if (estado === "FALTA") falta = true;
};
const como = (win, mac, linux) => (SO === "win32" ? win : SO === "darwin" ? mac : linux);

// Node
const mayor = Number(process.versions.node.split(".")[0]);
if (mayor >= 22) fila("OK", "Node", `v${process.versions.node}`);
else fila("FALTA", "Node", `v${process.versions.node} (hace falta 22 o más nuevo)`, como("winget install OpenJS.NodeJS.LTS", "brew install node", "nvm install 22  (o el paquete de NodeSource)"));

// ffmpeg y ffprobe
for (const bin of ["ffmpeg", "ffprobe"]) {
  const r = spawnSync(bin, ["-version"], { encoding: "utf8" });
  if (r.error || r.status !== 0) {
    fila("FALTA", bin, "no está en el PATH", como("winget install Gyan.FFmpeg  (y abre una terminal nueva)", "brew install ffmpeg", "sudo apt install ffmpeg"));
    continue;
  }
  const version = /version\s+(\S+)/.exec(r.stdout)?.[1] ?? "?";
  const principal = Number(/^n?(\d+)/.exec(version)?.[1]);
  if (Number.isFinite(principal) && principal < 6) fila("AVISO", bin, `${version} (se probó con 6 o más nuevo; la mezcla puede fallar)`, "actualiza ffmpeg");
  else fila("OK", bin, version);
}
// libx264 y los filtros que usa la mezcla
{
  const enc = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" }).stdout ?? "";
  const fil = spawnSync("ffmpeg", ["-hide_banner", "-filters"], { encoding: "utf8" }).stdout ?? "";
  if (enc && !/libx264/.test(enc)) fila("AVISO", "ffmpeg libx264", "este ffmpeg no trae H.264 (libx264)", "instala un build completo de ffmpeg");
  const faltan = ["loudnorm", "sidechaincompress", "amix", "adelay", "ebur128", "silencedetect", "atempo"].filter((f) => fil && !new RegExp(`\\s${f}\\s`).test(fil));
  if (fil && faltan.length) fila("AVISO", "ffmpeg filtros", `faltan: ${faltan.join(", ")}`, "instala un build completo de ffmpeg");
}

// npm y su registro
// npm es un .cmd en Windows: se llama por el shell, con el comando entero en una cadena (sin argumentos sueltos).
const npm = spawnSync("npm --version", { encoding: "utf8", shell: true });
if (npm.error || npm.status !== 0) fila("FALTA", "npm", "no responde", "viene con Node: reinstala Node");
else fila("OK", "npm", npm.stdout.trim());

async function llega(url) {
  try {
    const r = await fetch(url, { method: "GET", signal: AbortSignal.timeout(10000) });
    return r.status;
  } catch (e) {
    return e.cause?.code ?? e.name ?? "error";
  }
}
const reg = await llega("https://registry.npmjs.org/remotion");
if (reg === 200) fila("OK", "Red a npm", "registry.npmjs.org responde");
else fila("FALTA", "Red a npm", `registry.npmjs.org: ${reg}`, "revisa tu conexión o el proxy (npm config get proxy)");
// Solo un GET a /health: no lee ni cambia nada de tu cuenta.
const origen = new URL(process.env.METEOR_API_URL || "https://api.met.meteor.com.co/api/v1").origin;
const met = await llega(`${origen}/health`);
if (met === 200) fila("OK", "Red a Meteor", `${new URL(origen).host} responde`);
else fila("AVISO", "Red a Meteor", `${new URL(origen).host}: ${met}`, "sin esto no hay voz, recetas, estilos ni subida");

// Espacio, memoria y núcleos
try {
  const s = statfsSync(process.cwd());
  const gb = (s.bavail * s.bsize) / 1024 ** 3;
  fila(gb >= 3 ? "OK" : "AVISO", "Disco libre", `${gb.toFixed(1)} GB aquí (${process.cwd()})`, gb >= 3 ? "" : "un proyecto de Remotion con su navegador ocupa ~1,5 GB; deja al menos 3 GB");
} catch {
  fila("AVISO", "Disco libre", "no pude medirlo");
}
const ram = os.totalmem() / 1024 ** 3;
fila(ram >= 8 ? "OK" : "AVISO", "Memoria", `${ram.toFixed(1)} GB`, ram >= 8 ? "" : "con menos de 8 GB renderiza con --concurrency=2");
fila("OK", "Núcleos", `${os.cpus().length}`);

// API key (solo si está; no se muestra)
const hallada = buscarKey();
const key = hallada?.key ?? "";
const deDonde = hallada?.origen === "env" ? "de la variable METEOR_API_KEY" : "la del plugin";
if (key.startsWith("met_test_")) fila("AVISO", "API key de Meteor", `presente (${deDonde}), pero es de prueba`, "sube archivos, pero la voz pide una key live (met_live_…)");
else if (key) fila("OK", "API key de Meteor", `presente (${deDonde}, live)`);
else fila("AVISO", "API key de Meteor", "no está", "escribe /plugin configure meteor@meteor, pega la key y abre Claude Code de nuevo; ver el README del plugin");
// De qué cuenta es la key y qué permisos trae (GET /me: solo lee la identidad de la key; no gasta nada).
if (key) {
  try {
    const r = await fetch(`${process.env.METEOR_API_URL || "https://api.met.meteor.com.co/api/v1"}/me`.replace(/([^:])\/\/+/g, "$1/"), {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) fila("AVISO", "Cuenta de la key", `GET /me respondió ${r.status}`, r.status === 401 ? "la key no es válida o la revocaron: crea otra" : "");
    else {
      const j = await r.json();
      const yo = j?.success === true && "data" in j ? j.data : j;
      fila("OK", "Cuenta de la key", `workspace ${yo?.workspace?.id ?? "?"}${yo?.workspace?.slug ? ` (${yo.workspace.slug})` : ""}`, "debe ser la misma cuenta con que conectaste el conector de Meteor (met_whoami)");
      const tiene = new Set(yo?.api_key?.scopes ?? []);
      const faltan = ["files:write", "audio:generate"].filter((s) => !tiene.has(s));
      if (faltan.length) fila("AVISO", "Permisos de la key", `le faltan: ${faltan.join(", ")}`, "files:write sube a la Mediateca y a Studio; audio:generate graba la voz. Crea otra key con esos permisos");
    }
  } catch (e) {
    fila("AVISO", "Cuenta de la key", `no pude leerla (${e.cause?.code ?? e.name})`);
  }
}

// Linux: las librerías que pide el navegador de Remotion
if (SO === "linux") fila("AVISO", "Linux", "el navegador de Remotion necesita librerías del sistema", "si `npx remotion browser ensure` o el render fallan al abrir Chrome, instala las de remotion.dev/docs/miscellaneous/linux-dependencies");

const ancho = Math.max(...filas.map((f) => f.que.length));
for (const f of filas) {
  console.log(`${f.estado.padEnd(6)} ${f.que.padEnd(ancho)}  ${f.detalle}${f.arreglo ? `\n${" ".repeat(ancho + 9)}→ ${f.arreglo}` : ""}`);
}
console.log(falta ? "\nFalta algo obligatorio: arréglalo antes de empezar un video." : "\nListo para hacer videos.");
// exitCode y no process.exit(): en Windows, salir de golpe tras un fetch puede tumbar Node (UV_HANDLE_CLOSING).
process.exitCode = falta ? 1 : 0;
