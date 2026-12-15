import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

/** `met chat` — REPL sobre el stream de Runs, para probar un prompt sin código. */
export async function cmdChat(args: string[]): Promise<void> {
  const { values } = parseArgs({ args, options: COMMON_OPTIONS, allowPositionals: true });
  const flags = commonFlags(values);
  if (!process.stdin.isTTY) fail('`met chat` es interactivo; sin TTY usa `met run`.', 2);

  const met = await buildClient(flags);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  info(c.dim(`Chat con ${flags.met ?? 'tu Met'} — Ctrl+C para salir.\n`));

  const ask = () => rl.question(c.cyan('› '), async (line) => {
    const input = line.trim();
    if (!input) return ask();
    if (input === '/exit' || input === '/quit') { rl.close(); return; }
    try {
      for await (const ev of met.runs.stream({ met: flags.met, input })) {
        if (ev.type === 'run.output') process.stdout.write(String((ev.data as { output?: string })?.output ?? ''));
        else if (ev.type === 'run.failed') info(c.red('  ✗ ' + String((ev.data as { error?: string })?.error ?? 'falló')));
      }
      process.stdout.write('\n\n');
    } catch (err) {
      info(c.red('  ✗ ' + errMessage(err)));
    }
    ask();
  });
  ask();
}
