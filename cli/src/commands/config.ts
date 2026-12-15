import { parseArgs } from 'node:util';
import { loadConfig, saveConfig, configPath } from '../config.js';
import { c, fail, info } from '../term.js';

/** `met config` — la config local: key, workspace y los dos hosts. */
export function cmdConfig(args: string[]): void {
  const sub = args[0];
  if (sub === 'show') {
    const cfg = loadConfig();
    // Mostramos SOLO el prefijo de tipo (`met_live_…`/`met_test_…`), sin bytes del
    // secreto (antes se filtraban ~3 chars tras el prefijo de 9).
    const prefix = cfg.api_key?.match(/^(met_(?:live|test)_)/)?.[1] ?? 'met_';
    const masked = cfg.api_key ? prefix + '…' : '(no configurada)';
    process.stdout.write(JSON.stringify({ ...cfg, api_key: masked, path: configPath() }, null, 2) + '\n');
    return;
  }
  if (sub === 'set') {
    const { values } = parseArgs({
      args: args.slice(1),
      options: {
        key: { type: 'string' },
        workspace: { type: 'string' },
        'base-url': { type: 'string' },
        'partner-base-url': { type: 'string' },
      },
    });
    const patch: Record<string, unknown> = {};
    if (values.key) patch.api_key = String(values.key);
    if (values.workspace) patch.workspace_id = Number(values.workspace);
    if (values['base-url']) patch.base_url = String(values['base-url']);
    if (values['partner-base-url']) patch.partner_base_url = String(values['partner-base-url']);
    if (Object.keys(patch).length === 0) {
      fail('nada para guardar. Pasa --key / --workspace / --base-url / --partner-base-url.', 2);
    }
    saveConfig(patch);
    info(c.green('✓') + ` config guardada en ${configPath()}`);
    return;
  }
  fail('uso: met config <set|show>', 2);
}
