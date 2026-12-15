// Al abrir cada sesión de Claude Code: deja la API key de Meteor donde los scripts del plugin la pueden leer.
//
// La persona le da la key al plugin al instalarlo (userConfig.api_key, sensible: Claude Code la guarda como secreto).
// El conector de Meteor la recibe directo en .mcp.json, pero los scripts que Claude corre (la voz, las subidas a la
// Mediateca) no: Claude Code solo se la entrega a los hooks, en CLAUDE_PLUGIN_OPTION_API_KEY. Este hook la copia a
// la carpeta privada del plugin (CLAUDE_PLUGIN_DATA, en ~/.claude/plugins/data/), solo legible por el usuario, y
// la borra si la persona la quitó.
//
// No imprime nada: lo que un hook de inicio de sesión escribe en la salida le llega a Claude como contexto.
import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const carpeta = process.env.CLAUDE_PLUGIN_DATA;
const key = (process.env.CLAUDE_PLUGIN_OPTION_API_KEY || "").trim();

if (carpeta) {
  const archivo = join(carpeta, "api-key");
  try {
    if (key) {
      mkdirSync(carpeta, { recursive: true });
      writeFileSync(archivo, key, { mode: 0o600 });
      try {
        chmodSync(archivo, 0o600);
      } catch {}
    } else {
      rmSync(archivo, { force: true });
    }
  } catch {
    // Sin la copia, los scripts lo dicen al usarse («No encuentro la API key…»); el conector no depende de esto.
  }
}
