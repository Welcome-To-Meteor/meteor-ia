import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';

/**
 * Config local del CLI (§3.17): precedencia flags > env > `~/.config/met/config.json`.
 * La key es secreta → el archivo se guarda con permisos 600.
 */
export interface MetConfig {
  api_key?: string;
  workspace_id?: number;
  base_url?: string;
  /** Host de la API de Partners. Es otro backend, así que no se deriva de `base_url`. */
  partner_base_url?: string;
}

const CONFIG_DIR = join(homedir(), '.config', 'met');
const CONFIG_PATH = join(CONFIG_DIR, 'config.json');

export function loadConfig(): MetConfig {
  try {
    if (!existsSync(CONFIG_PATH)) return {};
    return JSON.parse(readFileSync(CONFIG_PATH, 'utf8')) as MetConfig;
  } catch {
    return {};
  }
}

export function saveConfig(patch: Partial<MetConfig>): MetConfig {
  const current = loadConfig();
  const next = { ...current, ...patch };
  // Dir 0700 y archivo 0600 desde su CREACIÓN (el `mode` de writeFileSync solo
  // aplica al crear): así la key nunca queda world-readable ni siquiera en la
  // ventana entre escribir y el chmod. El chmod re-asegura archivos preexistentes
  // que se hubieran creado con permisos laxos por una versión anterior.
  try { mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 }); } catch { /* best-effort */ }
  writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), { mode: 0o600 });
  try { chmodSync(CONFIG_PATH, 0o600); } catch { /* best-effort en Windows */ }
  return next;
}

export function configPath(): string {
  return CONFIG_PATH;
}

/** Resuelve la key efectiva: flag > `MET_API_KEY` > config. */
export function resolveApiKey(flagKey?: string): string | undefined {
  return flagKey || process.env.MET_API_KEY || loadConfig().api_key;
}

/** Resuelve el workspace efectivo: flag > `MET_WORKSPACE` > config. */
export function resolveWorkspaceId(flagWs?: number): number | undefined {
  if (flagWs != null && Number.isFinite(flagWs)) return flagWs;
  const env = Number(process.env.MET_WORKSPACE);
  if (Number.isFinite(env) && env > 0) return env;
  return loadConfig().workspace_id;
}

/** Resuelve el host base: flag/env > config > default del SDK. */
export function resolveBaseUrl(flagUrl?: string): string | undefined {
  return flagUrl || process.env.MET_BASE_URL || loadConfig().base_url;
}

/**
 * Resuelve el host de la API de Partners. Vive aparte de `base_url` porque lo
 * sirve otro backend: apuntar `--base-url` a un entorno NO mueve `met partner`.
 */
export function resolvePartnerBaseUrl(flagUrl?: string): string | undefined {
  return flagUrl || process.env.MET_PARTNER_BASE_URL || loadConfig().partner_base_url;
}
