import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info, statusColor } from '../term.js';
const TASKS_USAGE = 'uso: met tasks <list|show> [id] [--json]';

/**
 * `met tasks` — listar y ver las tareas del workspace.
 *
 * RETIRADO en 2026-09 (P-0122): `run` y `executions`, y el historial dentro de
 * `show`. `ed0dd591c` borró del backend la ejecución de tareas y los
 * disparadores; el SDK se encogió en `c9acf9746` y el CLI quedó llamando a
 * métodos que ya no existen — `tsc` lo cazó, pero recién cuando el pre-push
 * dejó de morirse antes. Lo que corre solo se arma en Flujos.
 */
export async function cmdTasks(args: string[]): Promise<void> {
  const sub = args[0];
  // `run` y `executions` se nombran aparte para dar un error que EXPLICA, en vez
  // del genérico: quien tenga un cron con `met tasks run` merece saber que la
  // función se retiró y adónde se mudó, no leer «uso: ...» y pensar que escribió mal.
  if (sub === 'run' || sub === 'executions') {
    fail(
      `\`met tasks ${sub}\` se retiró en 2026-09: la API ya no ejecuta tareas ` +
        `(P-0122). Lo que corre solo se arma en Flujos — mira \`met flows\`.`,
      2,
    );
  }
  if (!sub || !['list', 'show'].includes(sub)) fail(TASKS_USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: { ...COMMON_OPTIONS },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const taskId = positionals[0];

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      const tasks = await met.tasks.list();
      if (flags.json) {
        process.stdout.write(JSON.stringify(tasks, null, 2) + '\n');
        return;
      }
      if (tasks.length === 0) {
        info(c.dim('(sin tareas)'));
        return;
      }
      for (const t of tasks) {
        process.stdout.write(`${c.dim((t.id ?? '').padEnd(38))}  ${statusColor(t.status)}  ${t.name ?? ''}\n`);
      }
      return;
    }

    if (!taskId) fail(`falta el id de la tarea. ${TASKS_USAGE}`, 2);

    // sub === 'show'
    const task = await met.tasks.retrieve(taskId);
    if (flags.json) {
      process.stdout.write(JSON.stringify({ task }, null, 2) + '\n');
      return;
    }
    process.stdout.write(`${c.bold(task.name ?? taskId)}  ${statusColor(task.status)}\n`);
    if (task.description) process.stdout.write(c.dim(String(task.description)) + '\n');
  } catch (err) {
    fail(errMessage(err));
  }
}
