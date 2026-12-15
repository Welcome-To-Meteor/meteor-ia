#!/usr/bin/env node
import { createRequire } from 'node:module';
import { c, fail, info } from './term.js';
import { cmdConfig } from './commands/config.js';
import { cmdRun, cmdRuns } from './commands/runs.js';
import { cmdTasks } from './commands/tasks.js';
import { cmdChat } from './commands/chat.js';
import { cmdListen } from './commands/listen.js';
import { cmdPartner } from './commands/partner.js';
import { cmdFlows } from './commands/flows.js';
import { cmdCollections } from './commands/collections.js';
import { cmdItems } from './commands/items.js';
import { cmdContacts } from './commands/contacts.js';
import { cmdWhoami } from './commands/whoami.js';
import { cmdAgents } from './commands/agents.js';
import { cmdBilling } from './commands/billing.js';
import { cmdInboundWebhooks, cmdWebhooksDeprecated } from './commands/webhooks.js';
import { cmdWebhookEndpoints } from './commands/webhook-endpoints.js';
import { cmdSnapshots } from './commands/snapshots.js';
import { cmdSites } from './commands/sites.js';

/**
 * CLI `met` (§3.17) — ejecuta y conversa con tus Mets desde la terminal,
 * reutilizando `@meteor.ia/sdk` (dogfooding). Diseño clig.dev: `--json` en
 * consultas, stdout=datos / stderr=progreso, detección de TTY (sin TTY → sin
 * colores ni prompts), `NO_COLOR`, exit codes documentados
 * (0 ok · 1 error · 2 uso), precedencia flags > env > config.
 *
 * Este archivo es **solo el despachador y la ayuda**. Cada grupo de comandos vive
 * en `commands/<dominio>.ts`, el cliente y las flags comunes en `client.ts`, y el
 * formato de terminal en `term.ts`. Antes estaba todo junto y con el tercer grupo
 * de comandos pasó de 400 a 639 líneas — que es exactamente el punto en que un
 * archivo así deja de leerse.
 */

/**
 * Sale del `package.json`, que es lo que npm publica y lo único que el usuario puede
 * comprobar con `npm ls`. Estaba escrita a mano acá y se quedó en `0.5.0` cuando el
 * paquete ya iba en `0.5.1`: dos fuentes para el mismo número siempre divergen, y la
 * que se actualiza a mano es la que se queda atrás.
 */
const VERSION: string = createRequire(import.meta.url)('../package.json').version;

const HELP = `${c.bold('met')} — CLI de Meteor (v${VERSION})

${c.bold('Uso:')} met <comando> [opciones]

${c.bold('Comandos:')}
  ${c.cyan('run')} <input>       Ejecuta un Met y muestra la salida (streaming por default en TTY).
  ${c.cyan('runs list')}         Historial de runs del workspace (--status, --limit, --json).
  ${c.cyan('runs cancel')} <id>  Cancela un run en curso (lo que ya ejecutó se cobra).
  ${c.cyan('tasks list')}        Tareas del workspace.
  ${c.cyan('tasks show')} <id>   Detalle de una tarea.
  ${c.cyan('agents')}            Los Mets del workspace: list, show <id> (con sus herramientas).
  ${c.cyan('collections')}       Colecciones del workspace: list, show <id> (con su esquema de campos).
  ${c.cyan('items')}             Filas de una colección: list, show, create, update.
  ${c.cyan('contacts')}          CRM: list, show <id>, send <id> "mensaje".
  ${c.cyan('chat')}              REPL interactivo con un Met sobre el stream de Runs.
  ${c.cyan('listen')}            Escucha los eventos del workspace en vivo; --forward los reenvía a tu app local.
  ${c.cyan('partner')} <recurso> Tu negocio de partner: clients, leads, projects, commissions, payouts.
  ${c.cyan('partner tickets')}   Soporte: list, show <id>, reply <id> "mensaje".
  ${c.cyan('snapshots')}         Plantillas: list, show <slug>, claim <id>, install <id> --set clave=valor.
  ${c.cyan('sites')}             Sitios estáticos: list, create <slug>, deploy <carpeta|zip>, versions, rollback.
  ${c.cyan('config set')}        Guarda key/workspace/base-url en ~/.config/met/config.json.
  ${c.cyan('config show')}       Muestra la config activa (la key va enmascarada).
  ${c.cyan('flows pull')} <id>   Exporta un flujo a JSON portable (-o <archivo>, o stdout).
  ${c.cyan('flows push')} <f>    Importa/actualiza un flujo desde un .flow.json (--target <id>).
  ${c.cyan('billing')}           Consumo de Energía: resumen, ejecuciones (el detalle), saldo.
  ${c.cyan('inbound-webhooks')}  Ingreso de terceros: list, show, events <id>, sample <id>.
  ${c.cyan('webhook-endpoints')} Entrega a tu servidor: list, deliveries <id>, test <id>, retry <id> <delivery>.
  ${c.cyan('whoami')}            Verifica la key activa: si autentica, si le falta scope, contra qué host.
  ${c.cyan('help')}              Esta ayuda.

${c.bold('Opciones comunes:')}
  --met <nombre>       Qué Met ejecutar (default: el del workspace).
  --workspace <id>     Workspace target (o MET_WORKSPACE).
  --key <met_...>      API key (o MET_API_KEY; o la guardada en config).
  --base-url <url>     Host de la API (o MET_BASE_URL).
  --partner-base-url   Host de la API de Partners (o MET_PARTNER_BASE_URL).
  --json               Salida en JSON (para pipes/CI).
  --no-stream          Espera el resultado completo en vez de streamear.

${c.bold('Ejemplos:')}
  met config set --key met_live_xxx --workspace 7
  met run "Resume los leads de hoy"
  met run "Hola" --json --no-stream
  met runs list --status failed --limit 20
  met runs cancel run_01HXYZ
  met collections list
  met items list --collection 12 --limit 20
  met items create --collection 12 --set titulo="Casa en el norte" --set precio=250000
  met contacts send 42 "Ya quedó agendada la visita"
  met agents list
  met billing ejecuciones
  met inbound-webhooks events 12
  met webhook-endpoints test we_123
  met whoami
  met listen --forward http://localhost:3000/webhooks
  met listen --types run.completed,run.failed
  met partner leads --status won --json
  met partner tickets reply 84 "Ya quedó corregido, prueba de nuevo"
  met snapshots install 3f1e… --set negocio="Muebles del Norte" --set ciudad=Medellín
  met sites deploy dist --site mi-sitio
  met sites rollback mi-sitio
  echo "MET_API_KEY=met_..." && met chat --met ventas`;

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const command = argv[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    info(HELP);
    process.exit(command ? 0 : 2);
  }
  if (command === '--version' || command === '-v' || command === 'version') {
    process.stdout.write(VERSION + '\n');
    return;
  }

  if (command === 'config') return cmdConfig(argv.slice(1));
  if (command === 'run') return cmdRun(argv.slice(1));
  if (command === 'runs') return cmdRuns(argv.slice(1));
  if (command === 'tasks') return cmdTasks(argv.slice(1));
  if (command === 'collections') return cmdCollections(argv.slice(1));
  if (command === 'items') return cmdItems(argv.slice(1));
  if (command === 'contacts') return cmdContacts(argv.slice(1));
  if (command === 'chat') return cmdChat(argv.slice(1));
  if (command === 'listen') return cmdListen(argv.slice(1));
  if (command === 'partner') return cmdPartner(argv.slice(1));
  if (command === 'flows') return cmdFlows(argv.slice(1));
  if (command === 'agents') return cmdAgents(argv.slice(1));
  if (command === 'billing') return cmdBilling(argv.slice(1));
  if (command === 'inbound-webhooks') return cmdInboundWebhooks(argv.slice(1));
  if (command === 'webhook-endpoints') return cmdWebhookEndpoints(argv.slice(1));
  if (command === 'webhooks') return cmdWebhooksDeprecated(argv.slice(1));
  if (command === 'snapshots') return cmdSnapshots(argv.slice(1));
  if (command === 'sites') return cmdSites(argv.slice(1));
  if (command === 'whoami') return cmdWhoami(argv.slice(1));
  if (command === 'keys') {
    // `keys` estaba en la ayuda y solo imprimía este párrafo. Se reemplazó por
    // `whoami`, que sí llama a la API; el alias queda porque alguien ya lo tipeó.
    info('`met keys` ya no existe: las API keys se crean y revocan solo desde el panel');
    info('(Ajustes → Desarrolladores) y la API pública no tiene endpoint para listarlas.');
    info('Para verificar la key que estás usando: `met whoami`.');
    process.exit(2);
  }
  fail(`comando desconocido: ${command}. Prueba \`met help\`.`, 2);
}

main().catch((err) => {
  // `errMessage` vive en term.ts, pero acá el error puede venir de un import roto
  // antes de que nada esté cargado: se degrada a `message` plano a propósito.
  const e = err as { message?: string };
  fail(e?.message ?? String(err));
});
