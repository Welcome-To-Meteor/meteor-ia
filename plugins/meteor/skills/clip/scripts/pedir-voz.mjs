// Pide a Meteor la voz con el tiempo de cada palabra (POST /studio/voice, operación StudioVoiceController_voice)
// con la API key de METEOR_API_KEY, y guarda la respuesta COMPLETA en un archivo, sin tocar las URLs.
// GASTA ENERGÍA de la cuenta por cada línea grabada: no repitas líneas que no cambiaron.
//
//   node pedir-voz.mjs <lineas.json> <respuesta.json> [--otra-vez]
//
// <lineas.json>: el cuerpo de la operación, por ejemplo
//   { "lines": [ { "text": "Tu marca merece moverse.", "tone": "confident" } ], "voice_of": "Clip" }
// (también vale una lista suelta de líneas). Hasta 30 líneas de hasta 500 letras; sin corchetes ni asteriscos.
//
// Si <respuesta.json> ya existe y está completa, no se pide nada (esa voz ya se pagó); --otra-vez la graba de nuevo.
// Si quedó incompleta (`complete: false`: una línea falló a mitad y las anteriores ya se cobraron), correr el MISMO
// comando pide solo desde la línea que falló y junta todo en el mismo archivo.
//
// Pide una key live (met_live_…) con el permiso audio:generate: una key de prueba no graba voz.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { BASE, datos, errorDe, laKey, sinSobre } from "./meteor-api.mjs";

const args = process.argv.slice(2);
const OTRA_VEZ = args.includes("--otra-vez");
const [entrada, salida] = args.filter((a) => !a.startsWith("--"));
if (!entrada || !salida) {
  console.error("uso: node pedir-voz.mjs <lineas.json> <respuesta.json> [--otra-vez]");
  process.exit(2);
}

let cuerpo = JSON.parse(readFileSync(entrada, "utf8"));
if (Array.isArray(cuerpo)) cuerpo = { lines: cuerpo };
const lineas = cuerpo.lines ?? [];
if (!lineas.length) throw new Error('El cuerpo no trae "lines".');
if (lineas.length > 30) throw new Error(`Son ${lineas.length} líneas y Meteor graba hasta 30 por llamada: parte el guion en dos archivos.`);
for (const [i, l] of lineas.entries()) {
  if (!l.text || /[\[\]*]/.test(l.text)) throw new Error(`Línea ${i + 1}: falta "text" o trae corchetes o asteriscos (la voz los lee).`);
  if (l.text.length > 500) throw new Error(`Línea ${i + 1}: pasa de 500 letras; pártela.`);
  if (l.tone !== undefined && !/^[a-z]+( [a-z]+)?$/.test(String(l.tone).trim().toLowerCase())) {
    throw new Error(`Línea ${i + 1}: el tono va en inglés, una o dos palabras (excited, very confident).`);
  }
}

// ¿Hay una respuesta de antes?
let previa = null;
if (existsSync(salida) && !OTRA_VEZ) {
  previa = sinSobre(JSON.parse(readFileSync(salida, "utf8")));
  if (previa?.complete !== false) {
    console.error(`Ya existe ${salida} y está completa: esa voz ya se pagó. Bórrala o pasa --otra-vez si de verdad quieres grabar de nuevo.`);
    process.exit(3);
  }
  const hechas = previa.lines ?? [];
  const igual = (a, b) => String(a ?? "").replace(/\s+/g, " ").trim() === String(b ?? "").replace(/\s+/g, " ").trim();
  if (hechas.length >= lineas.length || hechas.some((l, i) => !igual(l.text, lineas[i]?.text))) {
    console.error(
      `${salida} quedó incompleta, pero sus líneas grabadas no coinciden con el comienzo de ${entrada}. ` +
        "Si cambiaste el guion, guarda la respuesta nueva en otro archivo (o pasa --otra-vez).",
    );
    process.exit(3);
  }
}

const key = laKey();
if (key.startsWith("met_test_")) {
  throw new Error("La voz se graba con una key live (met_live_…): una key de prueba no la ejerce. Crea una live con el permiso audio:generate.");
}

const desde = previa ? (previa.lines ?? []).length : 0;
const pedido = { ...cuerpo, lines: lineas.slice(desde) };
const pedidoJson = JSON.stringify(pedido);
// El mismo pedido lleva la misma llave: si un corte de red obliga a repetirlo, Meteor no cobra dos veces.
const llave = `clip-voz-${createHash("sha256").update(pedidoJson + (OTRA_VEZ ? Date.now() : "")).digest("hex").slice(0, 40)}`;
if (desde) console.log(`Sigo la voz incompleta desde la línea ${desde + 1} (las ${desde} anteriores ya están grabadas y cobradas).`);

const r = await fetch(`${BASE}/studio/voice`, {
  method: "POST",
  headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": llave },
  body: pedidoJson,
});
if (!r.ok) throw await errorDe(r, "Meteor no grabó la voz");
const nueva = await datos(r);
if (!Array.isArray(nueva?.lines)) throw new Error(`La respuesta no trae "lines": ${JSON.stringify(nueva).slice(0, 400)}`);

// Junta lo de antes con lo nuevo: los índices y el error se cuentan desde el comienzo del guion.
const juntas = [...(previa?.lines ?? []), ...nueva.lines.map((l, i) => ({ ...l, index: desde + (Number.isInteger(l.index) ? l.index : i) }))];
const final = {
  complete: nueva.complete !== false,
  voice: nueva.voice ?? previa?.voice ?? null,
  duration_s: +juntas.reduce((s, l) => s + (Number(l.duration_s) || 0), 0).toFixed(3),
  lines: juntas,
  error: nueva.error ? { ...nueva.error, line_index: desde + (Number(nueva.error.line_index) || 0) } : null,
};
writeFileSync(salida, JSON.stringify(final, null, 1));

if (!final.complete) {
  console.error(
    `INCOMPLETA: se grabaron ${juntas.length} de ${lineas.length} líneas (ya cobradas). ${final.error?.message ?? ""}\n` +
      `Vuelve a correr el mismo comando para grabar desde la línea ${(final.error?.line_index ?? juntas.length) + 1}.`,
  );
  process.exitCode = 5;
} else {
  console.log(`${juntas.length} líneas grabadas (${final.duration_s} s de voz, ${final.voice ?? "voz de Clip"}) → ${salida}`);
  console.log(`Sigue con: node voz-lista.mjs ${salida} <carpeta-public>/voz`);
}
