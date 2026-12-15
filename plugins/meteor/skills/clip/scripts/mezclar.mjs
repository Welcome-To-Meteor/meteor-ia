// Mezcla el sonido de un video ya renderizado (sin audio): la voz en sus segundos, la música que baja sola cuando
// habla la voz, los efectos en sus cortes, y todo a −14 LUFS (lo que esperan Reels, TikTok y Shorts).
//
//   node mezclar.mjs --video <sin-audio.mp4> --salida <final.mp4>
//        [--voz <voz.json>]                  líneas con `inicio` y `archivo` (lo deja voz-lista.mjs)
//        [--musica <musica.mp3>] [--musica-vol 0.8]   se repite si es más corta que el video
//        [--efectos <efectos.json>]          [ { "archivo": "golpe.wav", "en": 1.2, "vol": 0.7 } ] (rutas relativas al json)
//        [--lufs -14]
//
// Se llama a ffmpeg sin shell, así que funciona igual en PowerShell, Git Bash, macOS y Linux.
// El video se copia tal cual (-c:v copy); el audio sale en AAC 192k a 48 kHz, con +faststart para redes.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const val = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const VIDEO = val("--video");
const SALIDA = val("--salida");
const VOZ = val("--voz");
const MUSICA = val("--musica");
const EFECTOS = val("--efectos");
const MUSICA_VOL = Number(val("--musica-vol") ?? 0.8);
const LUFS = Number(val("--lufs") ?? -14);
if (!VIDEO || !SALIDA) {
  console.error("uso: node mezclar.mjs --video <sin-audio.mp4> --salida <final.mp4> [--voz voz.json] [--musica m.mp3] [--musica-vol 0.8] [--efectos efectos.json] [--lufs -14]");
  process.exit(2);
}
for (const f of [VIDEO, VOZ, MUSICA, EFECTOS]) if (f && !existsSync(f)) throw new Error(`No existe ${f}`);

function probe(f) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" });
  if (r.error) throw new Error(`No encuentro ffprobe en el PATH (${r.error.code}).`);
  return Number(String(r.stdout).trim());
}
const DUR = probe(VIDEO);
if (!(DUR > 0)) throw new Error(`No pude leer la duración de ${VIDEO}.`);

const entradas = ["-i", VIDEO];
let n = 1;
const filtros = [];
const ms = (s) => Math.max(0, Math.round(s * 1000));

// ── Voz: cada línea en su segundo ──
const voces = [];
if (VOZ) {
  const v = JSON.parse(readFileSync(VOZ, "utf8"));
  const dir = path.dirname(VOZ);
  for (const l of v.lineas ?? []) {
    if (typeof l.inicio !== "number") throw new Error(`La línea «${l.texto}» no tiene "inicio": vuelve a correr voz-lista.mjs o pónselo a mano.`);
    const f = path.resolve(dir, l.archivo);
    if (!existsSync(f)) throw new Error(`Falta el audio ${f}`);
    entradas.push("-i", f);
    filtros.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms(l.inicio)}:all=1[v${voces.length}]`);
    voces.push(`[v${voces.length}]`);
    n++;
  }
}
if (voces.length) filtros.push(`${voces.join("")}amix=inputs=${voces.length}:normalize=0:duration=longest[voz]`);

// ── Efectos ──
const efectos = [];
if (EFECTOS) {
  const lista = JSON.parse(readFileSync(EFECTOS, "utf8"));
  const dir = path.dirname(EFECTOS);
  for (const e of Array.isArray(lista) ? lista : lista.efectos ?? []) {
    const f = path.resolve(dir, e.archivo);
    if (!existsSync(f)) throw new Error(`Falta el efecto ${f}`);
    entradas.push("-i", f);
    filtros.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${e.vol ?? 0.7},adelay=${ms(e.en ?? 0)}:all=1[e${efectos.length}]`);
    efectos.push(`[e${efectos.length}]`);
    n++;
  }
}

// ── Música: se repite hasta cubrir el video y baja sola bajo la voz (sidechain) ──
let cama = null;
if (MUSICA) {
  entradas.push("-stream_loop", "-1", "-i", MUSICA);
  filtros.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${MUSICA_VOL},atrim=0:${DUR.toFixed(3)}[m0]`);
  n++;
  if (voces.length) {
    filtros.push(`[voz]asplit=2[vo][vk]`);
    filtros.push(`[m0][vk]sidechaincompress=threshold=0.04:ratio=9:attack=6:release=280[m]`);
    cama = "[m]";
  } else cama = "[m0]";
}

const capas = [];
if (cama) capas.push(cama);
if (voces.length) capas.push(MUSICA ? "[vo]" : "[voz]");
capas.push(...efectos);
if (!capas.length) throw new Error("No hay nada que mezclar: pasa --voz, --musica o --efectos.");

const mezcla = capas.length > 1 ? `${capas.join("")}amix=inputs=${capas.length}:normalize=0:duration=longest` : `${capas[0]}anull`;
filtros.push(`${mezcla},apad,atrim=0:${DUR.toFixed(3)}[pre]`);

// Sonoridad: se MIDE la mezcla, se le da la ganancia que falta para llegar a la meta y un limitador corta los picos
// en −1,2 dBTP. Así no se usa el modo dinámico de loudnorm (que bombea) ni el auto-nivel de alimiter (que viene
// encendido por defecto y sube todo después de normalizar: con él la prueba quedaba en −13,5 en vez de −14).
// Si el limitador se come sonoridad, una segunda vuelta corrige la diferencia.
function ffmpeg(a) {
  const r = spawnSync("ffmpeg", a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`No encuentro ffmpeg en el PATH (${r.error.code}).`);
  if (r.status !== 0) throw new Error(`ffmpeg no pudo mezclar:\n${r.stderr.slice(-3000)}\nFiltro: ${filtros.join(";\n")}`);
  return r.stderr;
}
const integradoDe = (stderr) => Number([...stderr.matchAll(/I:\s+(-?[0-9.]+) LUFS/g)].at(-1)?.[1]);
const medidaPrevia = integradoDe(
  ffmpeg(["-hide_banner", "-nostats", ...entradas, "-filter_complex", `${filtros.join(";")};[pre]ebur128[m]`, "-map", "[m]", "-t", DUR.toFixed(3), "-f", "null", "-"]),
);
if (!Number.isFinite(medidaPrevia) || medidaPrevia < -60) throw new Error(`La mezcla está casi en silencio (${medidaPrevia} LUFS): revisa los volúmenes.`);

const LIMITE = 10 ** (-1.2 / 20); // −1,2 dBTP en amplitud
let ganancia = LUFS - medidaPrevia;
let integrado = NaN;
for (let vuelta = 0; vuelta < 3; vuelta++) {
  ffmpeg([
    "-v", "error", "-y", ...entradas,
    "-filter_complex",
    `${filtros.join(";")};[pre]volume=${ganancia.toFixed(2)}dB,alimiter=limit=${LIMITE.toFixed(4)}:attack=5:release=60:level=disabled,aresample=48000[a]`,
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
    "-t", DUR.toFixed(3), "-movflags", "+faststart", SALIDA,
  ]);
  integrado = integradoDe(ffmpeg(["-hide_banner", "-nostats", "-i", SALIDA, "-af", "ebur128", "-f", "null", "-"]));
  if (!Number.isFinite(integrado) || Math.abs(integrado - LUFS) <= 0.5) break;
  ganancia += LUFS - integrado;
}
console.log(`Listo: ${SALIDA} (${DUR.toFixed(2)} s). Sonoridad integrada: ${integrado} LUFS (meta ${LUFS}).`);
