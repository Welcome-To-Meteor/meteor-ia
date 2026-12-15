// Lo común de los scripts que hablan con la API de Meteor con una API key (no con el conector MCP).
//
// La key es la que la persona le dio al plugin al instalarlo (Claude Code la guarda como secreto). Claude Code solo se
// la entrega a los hooks, así que el hook de inicio de sesión (hooks/guardar-llave.mjs) la deja en la carpeta privada
// del plugin y estos scripts la leen de ahí. Si existe la variable de entorno METEOR_API_KEY, manda ella.
// Nunca se imprime ni se escribe en otro lado.
// METEOR_API_URL cambia la base (por defecto https://api.met.meteor.com.co/api/v1), solo para pruebas.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";

export const BASE = (process.env.METEOR_API_URL || "https://api.met.meteor.com.co/api/v1").replace(/\/+$/, "");

/** Dónde dejó la key el hook: `<datos del plugin>/api-key`. La carpeta del plugin «meteor» se llama `meteor-<marketplace>`. */
function archivosDeLlave() {
  const candidatos = [];
  if (process.env.CLAUDE_PLUGIN_DATA) candidatos.push(join(process.env.CLAUDE_PLUGIN_DATA, "api-key"));
  const datos = join(process.env.CLAUDE_CONFIG_DIR || join(os.homedir(), ".claude"), "plugins", "data");
  try {
    const carpetas = readdirSync(datos).filter((n) => n === "meteor-meteor" || n.startsWith("meteor-"));
    carpetas.sort((a, b) => (a === "meteor-meteor" ? -1 : b === "meteor-meteor" ? 1 : a.localeCompare(b)));
    for (const c of carpetas) candidatos.push(join(datos, c, "api-key"));
  } catch {}
  return candidatos;
}

/** La key y de dónde salió (`env` o `plugin`), o null. No la imprime. */
export function buscarKey() {
  const env = (process.env.METEOR_API_KEY || "").trim();
  if (env) return { key: env, origen: "env" };
  for (const archivo of archivosDeLlave()) {
    try {
      if (!existsSync(archivo)) continue;
      const key = readFileSync(archivo, "utf8").trim();
      if (key) return { key, origen: "plugin" };
    } catch {}
  }
  return null;
}

// Un error sale en una línea que se entiende, sin la traza de Node (CLIP_DEPURAR=1 la muestra).
// Con exitCode y no process.exit(): en Windows, salir de golpe con un fetch recién cerrado puede tumbar Node con
// «Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)» (visto con Node 24.18).
if (!process.env.CLIP_DEPURAR) {
  process.on("uncaughtException", (e) => {
    console.error(`ERROR: ${e?.message ?? e}`);
    process.exitCode = 1;
  });
}

export function laKey() {
  const hallada = buscarKey();
  if (!hallada) {
    throw new Error(
      "No encuentro la API key de Meteor. Ponla en el plugin: escribe /plugin configure meteor@meteor, pega la key " +
        "(Meteor → Ajustes → Desarrolladores → Crear API key, live) y abre Claude Code de nuevo. Ver el README del plugin.",
    );
  }
  if (!/^met_(live|test)_/.test(hallada.key)) console.warn("AVISO: la API key no empieza con met_live_ ni met_test_.");
  return hallada.key;
}

/**
 * Toda respuesta correcta de la API viaja en un sobre `{ success: true, data: … }`: el recurso está en `data`.
 * Esto lo saca; si la respuesta no viene en sobre, la deja igual.
 */
export function sinSobre(json) {
  return json && typeof json === "object" && json.success === true && "data" in json ? json.data : json;
}

/** El cuerpo JSON de una respuesta correcta, ya sin el sobre. */
export async function datos(r) {
  return sinSobre(await r.json());
}

/** Explica en palabras los errores que más pasan. */
export async function errorDe(r, que) {
  let cuerpo = "";
  try {
    cuerpo = await r.text();
  } catch {}
  let code = "";
  try {
    const j = JSON.parse(cuerpo);
    code = j?.error?.code ?? j?.code ?? "";
  } catch {}
  const pista =
    r.status === 401
      ? "La key no es válida o fue revocada."
      : r.status === 403
        ? "La key no tiene el permiso (scope) que pide esta operación: créala de nuevo con ese permiso."
        : r.status === 404 && code === "studio_not_enabled"
          ? "Meteor Studio no está encendido en tu cuenta: pídeselo al equipo de Meteor."
          : r.status === 404 && code === "clip_not_found"
            ? "Clip no está en el equipo de Mets de tu cuenta: agrégalo en Mets (la voz se graba a su nombre)."
            : r.status === 404
              ? "La operación no existe en esta versión de Meteor (puede que todavía esté en construcción)."
              : r.status === 413
                ? "El archivo pasa de 25 MB."
                : r.status === 402
                  ? "La cuenta no tiene plan vigente o no le alcanza la Energía."
                  : "";
  return new Error(`${que}: HTTP ${r.status}. ${pista} ${cuerpo.slice(0, 600)}`.trim());
}

/** El workspace de la key (GET /me). */
export async function elWorkspace(key) {
  const r = await fetch(`${BASE}/me`, { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) throw await errorDe(r, "No pude leer tu cuenta (GET /me)");
  const yo = await datos(r);
  const id = yo?.workspace?.id;
  if (!id) throw new Error("La key no está operando ningún workspace (GET /me no trae workspace.id).");
  return { id, slug: yo.workspace.slug ?? null, scopes: yo?.api_key?.scopes ?? [], livemode: yo.livemode };
}
