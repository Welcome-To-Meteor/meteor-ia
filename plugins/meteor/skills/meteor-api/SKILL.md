---
name: meteor-api
description: Construir sobre Meteor: ejecutar agentes de IA (Mets), CRM y WhatsApp, tareas, datos y automatizaciones, por API REST, SDK o MCP.
---

# Meteor para agentes que codifican

Meteor es infraestructura agéntica como servicio: agentes de IA (**Mets**) que se
ejecutan por API, con CRM y canales de WhatsApp, colecciones de datos, tareas
ejecutables, webhooks y automatizaciones — todo detrás de una sola API.

Este pack te dice **cómo usarla bien**. Las herramientas te las da el servidor MCP;
lo que hay aquí es qué llamar en qué orden, qué límite tiene cada respuesta y qué
decide el servidor por ti.

## Las dos formas de entrar

**Servidor MCP** — el catálogo de 203 herramientas `met_*`, sobre
streamable-http:

    https://api.met.meteor.com.co/api/v1/mcp

Acepta **POST**. Autenticación con una API key `met_` en `Authorization: Bearer`.

**API REST y SDK** — para lo que el MCP no cubre. El SDK de TypeScript es
`@meteor.ia/sdk`; también hay uno de Python y un CLI (`@meteor.ia/cli`).

    npm i @meteor.ia/sdk

## Lo primero que hay que entender

**El catálogo se filtra por los scopes de tu key.** Una herramienta cuyo scope no
tienes **no aparece**, y eso es indistinguible de una herramienta que no existe. Si
buscas una y no está, revisa la key antes que la documentación.

**La Energía se debita por ejecución.** Ejecutar un Met o correr una tarea cuesta;
listar y leer, no. Un bucle que ejecuta un Met por cada fila de una colección gasta
tantas veces como filas tenga.

## Sub-skills

- **`meteor-api-conexion`** (`conexion/SKILL.md`) — Saber en qué workspace estás, qué permisos trae tu clave y qué herramientas puedes usar, antes de tocar nada.
- **`meteor-api-mets`** (`mets/SKILL.md`) — Correr un agente sobre un input, elegir cuál lo atiende, ver qué herramientas tiene o qué dejó esperando aprobación.
- **`meteor-api-crm`** (`crm/SKILL.md`) — Buscar o crear un contacto, mandarle un mensaje, agendarle una cita en un hueco libre, callar al Met para que conteste una persona.
- **`meteor-api-tasks`** (`tasks/SKILL.md`) — Repartir trabajo entre personas del equipo: crear una tarea, sus pasos, comentarios y vistas; ver qué rutinas puede aprenderse el equipo de Mets, en qué grupos trabajan y de dónde nació cada tarea.
- **`meteor-api-data`** (`data/SKILL.md`) — Leer o escribir los datos del negocio que el Met consulta al responder.
- **`meteor-api-automations`** (`automations/SKILL.md`) — Ejecutar pasos definidos de antemano, cuando no hace falta que un Met decida.
- **`meteor-api-sitios`** (`sitios/SKILL.md`) — Publicar o actualizar el sitio del negocio en su URL, ver sus versiones y volver a una anterior; o llenar el texto de una página de Meteor Web, como las casillas de un brief, sin tocar el diseño ni publicar.
- **`meteor-api-templates`** (`templates/SKILL.md`) — Montar un workspace desde una plantilla ya armada en vez de configurarlo pieza por pieza.
- **`meteor-api-cuenta`** (`cuenta/SKILL.md`) — Saber cuánta Energía queda y qué plan tienes, activar integraciones o revisar la actividad reciente.
- **`meteor-api-operaciones`** (`operaciones/SKILL.md`) — Hacer lo que ninguna herramienta con nombre propio cubre, buscando la operación en la API, viendo sus parámetros y llamándola.

## La documentación, en markdown

Todo el portal se sirve en texto plano para que lo leas sin HTML alrededor:

- Cualquier guía: cambia `.html` por `.md`, o pide `Accept: text/markdown` sobre
  la misma URL.
- El mapa del portal con las preguntas frecuentes: https://developers.meteor.com.co/llms.txt
- Las guías completas concatenadas: https://developers.meteor.com.co/llms-full.txt

## Recetas de punta a punta

- [Un agente que contesta WhatsApp](https://developers.meteor.com.co/guias/receta-whatsapp.md) — De un mensaje que entra por WhatsApp a una respuesta del Met, con tu lógica en el medio y el traspaso a una persona cuando hace falta.
- [Plantillas de WhatsApp por API](https://developers.meteor.com.co/guias/plantillas-whatsapp.md) — Crea plantillas de WhatsApp desde tu código, entérate cuando Meta las aprueba o las rechaza y entiende por qué son de la cuenta, no del número.
- [Sincronizar tu sistema con colecciones](https://developers.meteor.com.co/guias/receta-sincronizar-datos.md) — Espeja un catálogo, un inventario o una lista de precios dentro de Meteor para que tus Mets lo consulten sin que programes un endpoint por cada consulta.
- [Códigos OTP por WhatsApp](https://developers.meteor.com.co/guias/codigos-otp-whatsapp.md) — Envía códigos de verificación por WhatsApp desde tu backend con una plantilla de autenticación. Tú generas y validas el código; Meteor lo entrega.
- [Recibir eventos firmados en tu backend](https://developers.meteor.com.co/guias/receta-webhooks-firmados.md) — Un endpoint que recibe los eventos de tu workspace, verifica la firma y sobrevive a los reintentos sin procesar nada dos veces.
- [Ejecutar un Met desde GitHub Actions](https://developers.meteor.com.co/guias/receta-github-actions.md) — Poner un Met dentro de tu pipeline —resumir un despliegue, revisar un cambio o desplegar un flujo— con el código de salida reflejando el resultado.
- [Mostrar un run en vivo en tu UI](https://developers.meteor.com.co/guias/receta-streaming.md) — Pasar el stream del Met desde tu backend hasta el navegador, palabra por palabra, sin exponer la key y sin perder el resultado si el stream se corta.
- [Enlace a la conversación desde tu CRM](https://developers.meteor.com.co/guias/receta-enlace-a-la-conversacion.md) — Guarda en la ficha de cada cliente de tu sistema un enlace que abre su conversación en Meteor, buscándolo por teléfono, NIT o cédula.
