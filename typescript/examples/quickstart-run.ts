/**
 * Quickstart: ejecutar un Met y leer su salida — sync y en streaming.
 *
 *   MET_API_KEY=met_live_... MET_WORKSPACE_ID=7 npx tsx examples/quickstart-run.ts
 */
import Met from '@meteor.ia/sdk';

const met = new Met(requireEnv('MET_API_KEY'), {
  workspaceId: Number(process.env.MET_WORKSPACE_ID ?? 0) || undefined,
});

async function main() {
  // 1) Ejecución sincrónica: esperas el resultado completo.
  const run = await met.runs.create({ input: 'Dame un saludo corto para un lead nuevo.' });
  console.log('Run', run.id, '→', run.status);
  console.log(run.output);

  // 2) Streaming: procesas cada evento a medida que llega.
  console.log('\n--- streaming ---');
  for await (const ev of met.runs.stream({ input: '¿Qué puedo automatizar contigo?' })) {
    if (ev.type === 'run.output') console.log('output:', ev.data);
    else console.log(ev.type);
  }
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Falta la env var ${name}`);
  return v;
}

main().catch((err) => {
  console.error('Falló:', err.code ?? err.name, '-', err.message, err.requestId ? `(request ${err.requestId})` : '');
  process.exit(1);
});
