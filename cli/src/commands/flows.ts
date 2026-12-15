import { parseArgs } from 'node:util';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

/**
 * `met flows pull|push` — "Flows as Code": exporta un flujo a JSON portable y lo
 * vuelve a importar (mismo formato que Exportar/Importar del panel). El ciclo
 * git-native es `pull` → editar el `.flow.json` → `push --target <id>` (idempotente,
 * actualiza el borrador en vez de duplicar). Delegado al SDK (`met.flows.*`), sin
 * lógica de negocio acá: el CLI solo mueve el archivo y elige stdout vs -o.
 */
export async function cmdFlows(args: string[]): Promise<void> {
  const sub = args[0];
  if (sub === 'pull') return cmdFlowsPull(args.slice(1));
  if (sub === 'push') return cmdFlowsPush(args.slice(1));
  fail('uso: met flows <pull|push>. Ej: met flows pull <flowId> -o flujo.flow.json', 2);
}

async function cmdFlowsPull(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    options: { ...COMMON_OPTIONS, out: { type: 'string', short: 'o' } },
    allowPositionals: true,
  });
  const flowId = positionals[0];
  if (!flowId) fail('falta el id del flujo. Uso: met flows pull <flowId> [-o archivo]', 2);
  const met = await buildClient(commonFlags(values));
  try {
    const doc = await met.flows.exportFlow(flowId);
    const json = JSON.stringify(doc, null, 2);
    const out = values.out as string | undefined;
    if (out) {
      writeFileSync(out, json + '\n');
      info(c.green(`✓ flujo exportado a ${out}`));
    } else {
      process.stdout.write(json + '\n');
    }
  } catch (err) {
    fail(errMessage(err));
  }
}

async function cmdFlowsPush(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    options: { ...COMMON_OPTIONS, target: { type: 'string' } },
    allowPositionals: true,
  });
  const file = positionals[0];
  if (!file) fail('falta el archivo. Uso: met flows push <archivo.flow.json> [--target <flowId>]', 2);
  let doc: unknown;
  try {
    doc = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`no pude leer/parsear ${file}: ${errMessage(err)}`, 2);
  }
  const flags = commonFlags(values);
  const met = await buildClient(flags);
  try {
    const res = await met.flows.importFlow(doc, { targetFlowId: values.target as string | undefined });
    if (flags.json) {
      process.stdout.write(JSON.stringify(res, null, 2) + '\n');
      return;
    }
    const verb = res.mode === 'updated' ? 'actualizado' : 'creado';
    info(c.green(`✓ flujo ${verb} (borrador): ${res.flow?.name ?? res.flow?.id ?? ''}`));
    process.stdout.write((res.flow?.id ?? '') + '\n');
  } catch (err) {
    fail(errMessage(err));
  }
}
