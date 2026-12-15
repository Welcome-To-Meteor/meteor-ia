# Meteor IA — SDK, MCP y plugin para Claude

Todo lo de **Meteor IA** para construir sobre WhatsApp con la API oficial de WhatsApp Business:
mensajes, plantillas, contactos (CRM), webhooks firmados y agentes de IA (Mets). SDK de **TypeScript**
y de **Python**, una **CLI**, un **servidor MCP** remoto para GitHub Copilot, Claude, Cursor y cualquier
cliente MCP, y el **plugin de Claude Code** con las skills que le enseñan a tu agente a usar todo esto.

> No es Meteor.js. Meteor IA es la plataforma de agentes de IA para WhatsApp de
> [meteor.com.co](https://meteor.com.co); la documentación completa vive en
> [developers.meteor.com.co](https://developers.meteor.com.co).

| Paquete | Instalación | Carpeta |
|---|---|---|
| SDK de TypeScript · [`@meteor.ia/sdk`](https://www.npmjs.com/package/@meteor.ia/sdk) | `npm install @meteor.ia/sdk` | [`typescript/`](typescript/) |
| SDK de Python · [`meteor-ia`](https://pypi.org/project/meteor-ia/) | `pip install meteor-ia` | [`python/`](python/) |
| CLI · [`@meteor.ia/cli`](https://www.npmjs.com/package/@meteor.ia/cli) | `npm i -g @meteor.ia/cli` | [`cli/`](cli/) |
| Servidor MCP | `https://api.met.meteor.com.co/api/v1/mcp` | [`mcp/`](mcp/) (en inglés) · [mcp.html](https://developers.meteor.com.co/mcp.html) |
| Plugin de Claude Code `meteor` | `/plugin marketplace add Welcome-To-Meteor/meteor-ia` | [`plugins/meteor/`](plugins/meteor/) |

## Primer mensaje de WhatsApp en 5 minutos

1. Conecta WhatsApp a tu workspace de Meteor IA (panel → **Canales → WhatsApp**). Si eres una
   plataforma que conecta los números de sus clientes, el camino es la
   [guía de aprovisionamiento](https://developers.meteor.com.co/guias/aprovisionamiento.html).
2. Crea una key en **Ajustes → Desarrolladores → Crear API key**, entorno live, con los scopes
   `contacts:write` y `channels:send`. Una key `met_test_` no envía WhatsApp.
3. Desde tu celular, escríbele «hola» a tu número de WhatsApp de negocio. WhatsApp solo deja
   responder con texto libre durante las 24 horas siguientes al último mensaje de la persona;
   fuera de esa ventana lo único que entra es una
   [plantilla aprobada](https://developers.meteor.com.co/guias/plantillas-whatsapp.html).
4. Corre esto:

**TypeScript**

```ts
import Met from '@meteor.ia/sdk';

const met = new Met(process.env.MET_API_KEY!);

const contacto = await met.contacts.create({ phone: '+573001234567', name: 'Yo' });
await met.contacts.sendMessage(contacto.id, 'Hola desde la API de Meteor IA 👋');
```

**Python**

```python
import os
from meteor_ia import Met

met = Met(os.environ["MET_API_KEY"])

contacto = met.contacts.create(phone="+573001234567", name="Yo")
met.contacts.send_message(contacto["id"], "Hola desde la API de Meteor IA 👋")
```

`contacts.create` devuelve el contacto que ya existía si el teléfono ya está en tu CRM. Si la
ventana de 24 horas está cerrada, la API responde `409` con `code: "service_window_closed"`. Los
ejemplos completos, con ese caso manejado, están en
[`typescript/examples/primer-mensaje.ts`](typescript/examples/primer-mensaje.ts) y
[`python/examples/primer_mensaje.py`](python/examples/primer_mensaje.py).

## WhatsApp desde Copilot, Claude, Cursor o tu agente (MCP)

Meteor IA tiene un servidor MCP remoto: cualquier cliente que hable
[Model Context Protocol](https://modelcontextprotocol.io) —GitHub Copilot en VS Code, Claude,
ChatGPT, Codex, Cursor o un agente propio— se conecta y trabaja en tu workspace. No hay nada que
instalar ni correr en tu equipo: el servidor lo opera Meteor IA y su código no está en este
repositorio.

| | |
|---|---|
| Dirección | `https://api.met.meteor.com.co/api/v1/mcp` |
| Transporte | Streamable HTTP |
| Autenticación | Iniciar sesión en Meteor IA (OAuth 2.1) o una API key `met_` con el scope `mcp:use` |
| Nombre en el registro MCP | `co.com.meteor/meteor` |

**Qué puede hacer.** Opera: contesta conversaciones de WhatsApp, busca y actualiza contactos del
CRM, agenda recordatorios y ejecuta Mets. Construye: crea Mets, arma y publica flujos, programa
automatizaciones y crea colecciones. Lo que no tiene tool propia lo alcanza con tools genéricas que
llaman la API pública, salvo lo que se excluye a propósito (secretos, archivos binarios, endpoints
de partners, generación de medios con IA y borrados masivos de contactos). Las tools que ves
dependen de los permisos que apruebes.

### Configurar

Todos los clientes usan la misma dirección. Cuando el cliente lo pida, inicias sesión en Meteor IA
y apruebas los permisos: no hace falta crear ni pegar una API key.

**GitHub Copilot en VS Code**

```bash
code --add-mcp '{"name":"met","type":"http","url":"https://api.met.meteor.com.co/api/v1/mcp"}'
```

O en `.vscode/mcp.json`:

```json
{ "servers": { "met": { "type": "http", "url": "https://api.met.meteor.com.co/api/v1/mcp" } } }
```

Después abre Copilot Chat en modo **Agent**, inicia el servidor `met` e inicia sesión.

**Claude Code**

```bash
claude mcp add --transport http --scope user met https://api.met.meteor.com.co/api/v1/mcp
claude mcp login met
```

**Codex**

```bash
codex mcp add met --url https://api.met.meteor.com.co/api/v1/mcp
codex mcp login met
```

**Cursor** (`.cursor/mcp.json`)

```json
{ "mcpServers": { "met": { "url": "https://api.met.meteor.com.co/api/v1/mcp" } } }
```

**Claude Desktop y claude.ai:** Configuración → Conectores → Agregar conector personalizado, con
la misma dirección.

**Agente propio:** manda una API key con el scope `mcp:use` como `Authorization: Bearer met_...`.
Las keys se crean en **Ajustes → Desarrolladores**.

¿Varios workspaces en el mismo cliente? Dale a cada conexión su nombre (por ejemplo
`met-mi-empresa`): cada una inicia sesión aparte y queda en su workspace.

### Usar

Pídele al asistente en lenguaje normal, por ejemplo:

- «Muéstrame las conversaciones de WhatsApp que esperan respuesta hoy y redacta las respuestas».
- «Busca el contacto con teléfono +57 300 000 0000 y ponle la etiqueta `vip`».
- «Crea un flujo que salude a los contactos nuevos de WhatsApp y les pregunte qué necesitan».

### Cómo funciona el inicio de sesión

Sin credenciales, el servidor responde `401` con `WWW-Authenticate` y el cliente sigue el
descubrimiento OAuth estándar (`/.well-known/oauth-protected-resource` → servidor de autorización
→ registro dinámico). La persona inicia sesión, revisa los permisos y los aprueba; el token queda
sobre el workspace en el que tiene la sesión abierta, se renueva solo y se revoca en
**Ajustes → Desarrolladores → Apps OAuth → Apps autorizadas**. Guía completa en
[developers.meteor.com.co/mcp.html](https://developers.meteor.com.co/mcp.html).

## Claude Code: el plugin `meteor`

Un plugin para Claude Code (la terminal, la app de escritorio y VS Code) que deja tu cuenta de Meteor y el
método de los Mets dentro de tu Claude. Lo instalas una vez, le das una API key de tu cuenta y queda todo:

```
/plugin marketplace add Welcome-To-Meteor/meteor-ia
/plugin install meteor@meteor
```

| Pieza | Qué hace |
|---|---|
| Conector de Meteor | Las herramientas `met_*` sobre tu cuenta, con tu API key, sin inicio de sesión aparte |
| Skill `meteor` | Qué hay en una cuenta, qué herramienta usar para cada cosa y las reglas que no se rompen |
| Skill `meteor-api` | Construir sobre Meteor por API, SDK o MCP: qué herramienta sigue a cuál, qué límite tiene cada respuesta y qué decide el servidor por ti |
| Skill `clip` | Videos con animación hechos en tu computador, con tu marca, la voz de Meteor y la entrega en Meteor Studio |
| Skill `clip-autor` | Escribir, publicar y editar recetas y estilos de autor de Meteor Studio |

Cómo crear la key, qué cuesta cada cosa, privacidad y qué hacer si algo falla:
[`plugins/meteor/README.md`](plugins/meteor/README.md).

## Para plataformas que conectan números de sus clientes

Si construyes un SaaS sobre WhatsApp, Meteor IA aprovisiona el workspace de cada cliente y te
entrega un enlace para que conecte su número (con coexistencia con la app de WhatsApp Business o
con un número dedicado), más una bandeja incrustable que hoy está en piloto. Guías:
[WhatsApp para plataformas](https://developers.meteor.com.co/guias/whatsapp-para-plataformas.html) ·
[Aprovisionamiento](https://developers.meteor.com.co/guias/aprovisionamiento.html) ·
[Para plataformas](https://developers.meteor.com.co/guias/para-plataformas.html).

## Para agentes de IA

- [`llms.txt`](https://developers.meteor.com.co/llms.txt) y
  [`llms-full.txt`](https://developers.meteor.com.co/llms-full.txt)
- Contrato OpenAPI: [`typescript/openapi.public.json`](typescript/openapi.public.json)
- [`typescript/AGENTS.md`](typescript/AGENTS.md): cómo usar el SDK desde un agente de código
- La skill [`meteor-api`](plugins/meteor/skills/meteor-api/SKILL.md): el criterio para usar la API, el
  SDK y el MCP. Viene en el plugin de Claude Code; para Cursor, Codex u otro agente que lea
  `.agents/skills/`, copia esa carpeta ahí.

## Sobre este repositorio

```
typescript/          SDK de TypeScript (@meteor.ia/sdk), con ejemplos y el contrato OpenAPI
python/              SDK de Python (meteor-ia), con ejemplos
cli/                 CLI (@meteor.ia/cli)
mcp/                 el servidor MCP remoto: qué hace y cómo se configura (en inglés)
.claude-plugin/      el marketplace «meteor» de Claude Code
plugins/meteor/      el plugin: conector, skills meteor, meteor-api, clip y clip-autor
```

Es un espejo de solo lectura: el código vive en el monorepo de Meteor IA y se publica aquí con
cada versión. Para reportar un problema o pedir algo, abre un
[issue](https://github.com/Welcome-To-Meteor/meteor-ia/issues). Licencia [MIT](LICENSE).

---

## English

Official **Meteor IA** SDKs for building on WhatsApp with the official WhatsApp Business API:
messages, templates, contacts (CRM), signed webhooks and AI agents. TypeScript
(`npm install @meteor.ia/sdk`), Python (`pip install meteor-ia`), a CLI and a remote MCP server
for Claude, Cursor and any MCP client (`https://api.met.meteor.com.co/api/v1/mcp`, documented in
[`mcp/`](mcp/)), and a Claude Code plugin with skills that teach your agent to use all of it
(`/plugin marketplace add Welcome-To-Meteor/meteor-ia`, then `/plugin install meteor@meteor`). The
quickstart above works as is; full docs at [developers.meteor.com.co/en](https://developers.meteor.com.co/en/).
