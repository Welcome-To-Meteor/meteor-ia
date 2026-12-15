// Revisa un video antes de entregarlo: códecs, medida, cuadros por segundo, duración, peso, sonoridad, y una hoja de
// cuadros (una imagen con N cuadros repartidos por todo el video) para MIRARLA, no suponer.
//
//   node revisar-video.mjs <final.mp4> [--hoja hoja.jpg] [--cuadros 12] [--columnas 6]
//                                       [--en 1.5,3.2]   cuadros sueltos en esos segundos (cuadro-1.5s.jpg…)
//
// Avisa si no es H.264 + AAC, si no es yuv420p, si pasa de 25 MB (el tope de la Mediateca de Meteor) o si la
// sonoridad se aleja más de 1,5 LU de −14.
import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const val = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const VIDEO = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
if (!VIDEO) {
  console.error("uso: node revisar-video.mjs <final.mp4> [--hoja hoja.jpg] [--cuadros 12] [--columnas 6] [--en 1.5,3.2]");
  process.exit(2);
}
const CUADROS = Number(val("--cuadros") ?? 12);
const COLUMNAS = Number(val("--columnas") ?? 6);
const HOJA = val("--hoja") ?? path.join(path.dirname(VIDEO), `${path.parse(VIDEO).name}-hoja.jpg`);

function corre(bin, a) {
  const r = spawnSync(bin, a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`No encuentro ${bin} en el PATH (${r.error.code}).`);
  return r;
}
const info = JSON.parse(corre("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,channels:format=duration,size,bit_rate", "-of", "json", VIDEO]).stdout);
const v = info.streams.find((s) => s.codec_type === "video");
const a = info.streams.find((s) => s.codec_type === "audio");
const dur = Number(info.format.duration);
const mb = statSync(VIDEO).size / 1024 / 1024;
const [num, den] = String(v?.r_frame_rate ?? "0/1").split("/").map(Number);
const fps = den ? num / den : 0;

const avisos = [];
if (!v) avisos.push("No tiene video.");
else {
  if (v.codec_name !== "h264") avisos.push(`El video es ${v.codec_name}, no h264.`);
  if (v.pix_fmt !== "yuv420p") avisos.push(`pix_fmt ${v.pix_fmt}: usa yuv420p para que se vea en todos lados.`);
}
if (!a) avisos.push("No tiene audio (las redes lo prefieren con pista de audio, aunque sea música).");
else if (a.codec_name !== "aac") avisos.push(`El audio es ${a.codec_name}, no aac.`);
if (mb > 25) avisos.push(`Pesa ${mb.toFixed(1)} MB: la Mediateca de Meteor acepta hasta 25 MB. Sube el CRF (18 → 23) antes que bajar la medida.`);

let lufs = null;
if (a) {
  const med = corre("ffmpeg", ["-hide_banner", "-i", VIDEO, "-af", "ebur128", "-f", "null", "-"]).stderr;
  lufs = Number([...med.matchAll(/I:\s+(-?[0-9.]+) LUFS/g)].at(-1)?.[1]);
  if (Number.isFinite(lufs) && Math.abs(lufs + 14) > 1.5) avisos.push(`Sonoridad ${lufs} LUFS: lejos de −14. Vuelve a mezclar con mezclar.mjs.`);
}

// Hoja de cuadros: N cuadros repartidos (en el centro de cada tramo), en una cuadrícula.
if (v && dur > 0) {
  const filas = Math.ceil(CUADROS / COLUMNAS);
  const ancho = v.width >= v.height ? 480 : 270;
  const r = corre("ffmpeg", ["-v", "error", "-y", "-i", VIDEO, "-vf", `fps=${CUADROS}/${dur.toFixed(3)},scale=${ancho}:-2,tile=${COLUMNAS}x${filas}:padding=6:margin=6:color=0x222222`, "-frames:v", "1", "-q:v", "3", HOJA]);
  if (r.status !== 0) avisos.push(`No pude hacer la hoja de cuadros: ${r.stderr}`);
}
const sueltos = [];
for (const s of (val("--en") ?? "").split(",").filter(Boolean)) {
  const f = path.join(path.dirname(VIDEO), `cuadro-${s}s.jpg`);
  corre("ffmpeg", ["-v", "error", "-y", "-ss", s, "-i", VIDEO, "-frames:v", "1", "-q:v", "2", f]);
  sueltos.push(f);
}

console.log(`Archivo:    ${VIDEO}`);
console.log(`Video:      ${v?.codec_name} ${v?.width}x${v?.height} ${fps.toFixed(2)} fps ${v?.pix_fmt}`);
console.log(`Audio:      ${a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} canales` : "sin audio"}`);
console.log(`Duración:   ${dur.toFixed(2)} s`);
console.log(`Peso:       ${mb.toFixed(2)} MB`);
console.log(`Sonoridad:  ${lufs ?? "—"} LUFS`);
console.log(`Hoja:       ${HOJA}  (ábrela y mírala)`);
for (const f of sueltos) console.log(`Cuadro:     ${f}`);
console.log(avisos.length ? `\nAVISOS:\n- ${avisos.join("\n- ")}` : "\nSin avisos.");
