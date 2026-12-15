// De la respuesta de la voz de Meteor a audios listos para el video, con el tiempo de cada palabra y el segundo en que
// entra cada línea.
//
//   node voz-lista.mjs <respuesta.json> <carpeta> [--tempo 1.12] [--pausa 0.16] [--arranque 0.3] [--hueco 0.25]
//
// <respuesta.json>: la respuesta COMPLETA de la operación de voz de Meteor (StudioVoiceController_voice:
// { complete, voice, duration_s, lines: [{ index, text, audio_url, duration_s, words: [{ word, start_s, end_s }] }],
// error }), guardada sin tocar (la deja así pedir-voz.mjs). Si viene con `complete: false`, para y dice desde qué
// línea pedir de nuevo (--incompleta sigue con lo que hay).
// Baja cada audio a <carpeta>/voz-01.mp3, voz-02.mp3… Con --tempo lo lee más rápido (atempo, mismo tono); con --pausa
// corta toda pausa interna más larga que esa a 0,1 s y el silencio de los bordes. Los tiempos se corren con el audio.
// Escribe <carpeta>/voz.json:
//   { fps_sugerido, total, lineas: [ { texto, archivo, inicio, dur, palabras: [{ w, t0, t1 }] } ] }
// `t0`/`t1`: segundos desde el 0 de SU audio. `inicio`: segundo del video en que entra la línea (una tras otra, con
// --arranque antes de la primera y --hueco entre líneas). Si cambias un `inicio` a mano, el video y la mezcla lo siguen,
// porque los dos leen este archivo. Una palabra cae en el cuadro round((inicio + t0) * fps).
// Funciona en Windows, macOS y Linux: necesita ffmpeg y ffprobe en el PATH.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k, porDefecto = null) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : porDefecto);
const CON_VALOR = ["--tempo", "--pausa", "--arranque", "--hueco"];
const sueltos = args.filter((a, i) => !a.startsWith("--") && !CON_VALOR.includes(args[i - 1]));
const [entrada, carpeta] = sueltos;
if (!entrada || !carpeta) {
  console.error("uso: node voz-lista.mjs <respuesta.json> <carpeta> [--tempo 1.12] [--pausa 0.16] [--arranque 0.3] [--hueco 0.25] [--incompleta]");
  process.exit(2);
}
const TEMPO = opt("--tempo", 1);
const PAUSA = opt("--pausa");
const ARRANQUE = opt("--arranque", 0.3);
const HUECO = opt("--hueco", 0.25);
if (!(TEMPO >= 0.5 && TEMPO <= 2)) throw new Error("--tempo va entre 0.5 y 2 (atempo de ffmpeg).");

// ── La respuesta: se acepta en español o en inglés, y envuelta en { data } / { result } / { body } ──
let respuesta = JSON.parse(readFileSync(entrada, "utf8"));
for (let i = 0; i < 3; i++) {
  const dentro = respuesta?.data ?? respuesta?.result ?? respuesta?.body;
  if (dentro && typeof dentro === "object" && !Array.isArray(respuesta.lines ?? respuesta.lineas)) respuesta = dentro;
  else break;
}
const lineasCrudas = respuesta.lineas ?? respuesta.lines ?? [];
if (!Array.isArray(lineasCrudas) || !lineasCrudas.length) {
  throw new Error(`La respuesta no trae líneas grabadas (busqué "lines" y "lineas"). ${respuesta.error ?? respuesta.message ?? ""}`);
}
if (respuesta.complete === false && !args.includes("--incompleta")) {
  const desde = (respuesta.error?.line_index ?? lineasCrudas.length) + 1;
  throw new Error(
    `La voz quedó incompleta (${respuesta.error?.message ?? "una línea no se grabó"}). Vuelve a correr pedir-voz.mjs con el ` +
      `mismo guion: graba solo desde la línea ${desde}. Si de verdad quieres seguir con lo que hay, pasa --incompleta.`,
  );
}
if (respuesta.error) console.warn(`AVISO: la operación avisó: ${typeof respuesta.error === "string" ? respuesta.error : JSON.stringify(respuesta.error)}`);

const num = (...v) => v.find((x) => typeof x === "number" && Number.isFinite(x));
function palabraDe(p) {
  const w = p.w ?? p.word ?? p.text ?? p.palabra ?? "";
  // Segundos; si solo viene en milisegundos (start_ms), se pasa a segundos.
  let t0 = num(p.t0, p.start, p.start_s, p.inicio);
  let t1 = num(p.t1, p.end, p.end_s, p.fin);
  if (t0 === undefined && typeof p.start_ms === "number") t0 = p.start_ms / 1000;
  if (t1 === undefined && typeof p.end_ms === "number") t1 = p.end_ms / 1000;
  if (t0 === undefined || t1 === undefined) throw new Error(`Una palabra no trae tiempos que entienda: ${JSON.stringify(p)}`);
  return { w: String(w), t0, t1 };
}
const lineas = lineasCrudas.map((l, i) => {
  const audio = l.audio_url ?? l.url ?? l.audio?.url ?? l.audio ?? l.archivo;
  if (typeof audio !== "string" || !audio) throw new Error(`La línea ${i + 1} no trae audio (busqué audio_url, url, audio).`);
  const palabras = (l.palabras ?? l.words ?? l.timestamps ?? []).map(palabraDe);
  if (!palabras.length) console.warn(`AVISO: la línea ${i + 1} no trae tiempos por palabra: no se podrá sincronizar palabra por palabra.`);
  return { texto: l.texto ?? l.text ?? palabras.map((p) => p.w).join(" "), audio, palabras };
});

mkdirSync(carpeta, { recursive: true });

function ff(a) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...a], { encoding: "utf8" });
  if (r.error) throw new Error(`No encuentro ffmpeg en el PATH (${r.error.code}). Instálalo: ver REQUISITOS.md.`);
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
}
function duracion(f) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" });
  if (r.error) throw new Error(`No encuentro ffprobe en el PATH (${r.error.code}).`);
  return Number(String(r.stdout).trim());
}
function cortes(f, largo) {
  const txt = spawnSync("ffmpeg", ["-i", f, "-af", `silencedetect=noise=-38dB:d=${PAUSA}`, "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const ini = [...txt.matchAll(/silence_start: ([0-9.]+)/g)].map((m) => +m[1]);
  const fin = [...txt.matchAll(/silence_end: ([0-9.]+)/g)].map((m) => +m[1]);
  const out = [];
  ini.forEach((x, i) => {
    const y = fin[i] ?? largo;
    if (x < 0.03) out.push([0, Math.max(0, y - 0.02)]);
    else if (y >= largo - 0.02) out.push([x + 0.05, largo]);
    else if (y - x > PAUSA) out.push([x + 0.05, y - 0.05]);
  });
  return out.filter(([x, y]) => y - x > 0.02);
}

const salen = [];
let reloj = ARRANQUE;
for (const [i, l] of lineas.entries()) {
  const nombre = `voz-${String(i + 1).padStart(2, "0")}.mp3`;
  const destino = path.join(carpeta, nombre);
  const crudo = path.join(carpeta, `.crudo-${nombre}`);
  if (!existsSync(crudo)) {
    // Una URL se baja ya (las firmadas vencen); una ruta local (un audio que ya está en el computador) se copia.
    if (/^https?:\/\//i.test(l.audio)) {
      const r = await fetch(l.audio);
      if (!r.ok) throw new Error(`No pude bajar la línea ${i + 1}: HTTP ${r.status}. Si la URL venció, vuelve a pedir SOLO esa línea.`);
      writeFileSync(crudo, Buffer.from(await r.arrayBuffer()));
    } else {
      const local = path.isAbsolute(l.audio) ? l.audio : path.resolve(path.dirname(entrada), l.audio);
      copyFileSync(local, crudo);
    }
  }
  let actual = crudo;
  if (TEMPO !== 1) {
    const rapido = path.join(carpeta, `.rapido-${nombre}`);
    ff(["-i", crudo, "-af", `atempo=${TEMPO}`, "-b:a", "160k", rapido]);
    actual = rapido;
  }
  let quitados = [];
  if (PAUSA) {
    quitados = cortes(actual, duracion(actual));
    const quita = quitados.map(([x, y]) => `between(t,${x.toFixed(3)},${y.toFixed(3)})`).join("+");
    const corrido = path.join(carpeta, `.corrido-${nombre}`);
    ff(["-i", actual, "-af", quita ? `aselect='not(${quita})',asetpts=N/SR/TB` : "anull", "-b:a", "160k", corrido]);
    actual = corrido;
  }
  if (actual === crudo) ff(["-i", crudo, "-c:a", "libmp3lame", "-b:a", "192k", destino]);
  else renameSync(actual, destino);
  // El crudo se queda (es lo que se pagó: volver a correr no lo pide de nuevo); el intermedio, no.
  rmSync(path.join(carpeta, `.rapido-${nombre}`), { force: true });
  const mueve = (t) => t - quitados.reduce((acc, [x, y]) => acc + (t >= y ? y - x : t > x ? t - x : 0), 0);
  const dur = +duracion(destino).toFixed(3);
  // Ninguna palabra cae después de que su audio terminó (si cayera, saldría en pantalla cuando ya habla otra línea).
  const enElAudio = (t) => +Math.min(dur, Math.max(0, mueve(t / TEMPO))).toFixed(3);
  const palabras = l.palabras.map((p) => ({ w: p.w, t0: enElAudio(p.t0), t1: enElAudio(p.t1) }));
  salen.push({ texto: l.texto, archivo: nombre, inicio: +reloj.toFixed(3), dur, palabras });
  reloj += dur + HUECO;
}
const total = +(salen.at(-1).inicio + salen.at(-1).dur + 0.6).toFixed(3);
writeFileSync(path.join(carpeta, "voz.json"), JSON.stringify({ fps_sugerido: 30, total, lineas: salen }, null, 1));
console.log(`${salen.length} líneas, ${salen.reduce((t, l) => t + l.dur, 0).toFixed(1)} s de voz, video de ${total} s → ${path.join(carpeta, "voz.json")}`);
