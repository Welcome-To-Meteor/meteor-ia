import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

const USAGE = 'uso: met agents <list|show> [id] [--json]';

/**
 * `met agents` — qué Mets hay en el workspace.
 *
 * Existe porque `met run --met <nombre>` pedía un nombre que no había forma de averiguar
 * desde la terminal: había que abrir el panel o adivinar. `show` imprime además sus
 * herramientas, que es lo que responde la pregunta siguiente — *"¿por qué el Met no
 * hace X?"*, que casi siempre es que no tiene la herramienta y no que el prompt esté mal.
 */
export async function cmdAgents(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !['list', 'show'].includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: { ...COMMON_OPTIONS },
    allowPositionals: true,
  });
  const flags = commonFlags(values);

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      const agents = await met.agents.list();
      if (flags.json) {
        process.stdout.write(JSON.stringify(agents, null, 2) + '\n');
        return;
      }
      if (agents.length === 0) {
        info(c.dim('(sin Mets)'));
        return;
      }
      for (const a of agents) {
        process.stdout.write(`${c.dim(String(a.id ?? '').padStart(6))}  ${a.name ?? ''}\n`);
      }
      info(c.dim(`\nUsa el nombre con: met run "…" --met <nombre>`));
      return;
    }

    // sub === 'show'
    const id = Number(positionals[0]);
    if (!Number.isFinite(id)) fail(`falta el id numérico del Met. ${USAGE}`, 2);
    const [agent, tools] = await Promise.all([
      met.agents.retrieve(id),
      met.agents.tools(id).catch(() => null),
    ]);
    if (flags.json) {
      process.stdout.write(JSON.stringify({ agent, tools }, null, 2) + '\n');
      return;
    }
    process.stdout.write(`${c.bold(String(agent.name ?? id))}  ${c.dim(`#${id}`)}\n`);
    const lista = (tools ?? []) as { name?: string; source?: string }[];
    if (lista.length === 0) {
      info(c.dim('(sin herramientas)'));
      return;
    }
    process.stdout.write(c.dim(`\nherramientas (${lista.length}):\n`));
    for (const t of lista) {
      process.stdout.write(`  ${String(t.name ?? '').padEnd(30)} ${c.dim(String(t.source ?? ''))}\n`);
    }
  } catch (err) {
    fail(errMessage(err));
  }
}
