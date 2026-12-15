---
name: meteor-api-operaciones
description: Hacer lo que ninguna herramienta con nombre propio cubre, buscando la operación en la API, viendo sus parámetros y llamándola.
---

# Las demás operaciones de la API

**Cuándo:** Hacer lo que ninguna herramienta con nombre propio cubre, buscando la operación en la API, viendo sus parámetros y llamándola.

Cubre 5 herramienta(s) de Meteor (Las demás operaciones de la API).

## Herramientas

### `met_search_operations`

Busca entre TODAS las operaciones de la API pública de Met (más de 300) por palabras, en español o inglés: «crear colección», «publish flow», «plantilla whatsapp». Úsala solo cuando ninguna otra tool met_* hace lo que necesitas: las otras tools traen el contexto que esta no. Es el primer paso de tres: met_search_operations → met_describe_operation → met_call_read_operation (operaciones GET) o met_call_write_operation (las demás). Cada resultado dice si tu key la puede llamar (`available`) y si está excluida del MCP (`excluded`, con el motivo). No consume Energía.

_Scope:_ `mcp:use`

### `met_describe_operation`

Devuelve todo lo necesario para llamar una operación con met_call_read_operation (GET) o met_call_write_operation (las demás; `example.tool` dice cuál): método y ruta, parámetros de ruta y de query, el esquema del body, el scope que exige, si tu key la puede llamar, si exige `confirm: true`, y un ejemplo mínimo listo para adaptar. Es el segundo paso, después de met_search_operations. No consume Energía.

_Scope:_ `mcp:use`

### `met_call_read_operation`

Llama una operación GET de la API pública con tus permisos, la que no tenga una tool propia: consultar, listar, ver un detalle. No cambia nada. Tercer paso para leer: primero met_search_operations y met_describe_operation, que te dan los nombres exactos de parámetros; no los adivines. Si la operación no es GET responde `wrong_tool_for_operation`: esa va por met_call_write_operation. Pasa por los mismos controles que la API (scopes, modo de prueba, plan). Los secretos de la respuesta llegan como «[redactado]». Referencia de la API: https://developers.meteor.com.co/reference.html

_Scope:_ `mcp:use`

### `met_call_write_operation`

Llama una operación de la API pública que no es GET (crear, cambiar, borrar, enviar, publicar, ejecutar), con tus permisos, la que no tenga una tool propia. Tercer paso para escribir: primero met_search_operations y met_describe_operation, que te dan los nombres exactos de parámetros y body; no los adivines. Para leer usa met_call_read_operation: aquí una GET responde `wrong_tool_for_operation`. Pasa por los mismos controles que la API (scopes, modo de prueba, plan, reintentos sin duplicar). Borrar, difundir, importar en lote, publicar un flujo o ejecutar una automatización exigen `confirm: true`: confírmalo antes con la persona. Puede tener efectos reales (mensajes de WhatsApp, costo con Meta, Energía): lo dice la descripción de cada operación. Los secretos de la respuesta llegan como «[redactado]». Referencia de la API: https://developers.meteor.com.co/reference.html

_Scope:_ `mcp:use`

### `met_call_operation`

DEPRECADA (se retira el 2027-05-18): usa met_call_read_operation (GET) o met_call_write_operation. Ejecuta una operación de la API pública que no tenga una tool propia, si tu llave tiene su scope y no está excluida del MCP (met_describe_operation lo dice en `excluded`). Tercer paso: primero met_search_operations y met_describe_operation, que te dan los nombres exactos de parámetros y body; no los adivines. Pasa por los mismos controles que la API (scopes, modo de prueba, plan, reintentos sin duplicar). Borrar, difundir, importar en lote, publicar un flujo o ejecutar una automatización exigen `confirm: true`: confírmalo antes con la persona. Puede tener efectos reales (mensajes de WhatsApp, costo con Meta, Energía): lo dice la descripción de cada operación. Los secretos de la respuesta llegan como «[redactado]».

_Scope:_ `mcp:use`

## Para leer entero

- [Integraciones MCP](https://developers.meteor.com.co/guias/integraciones-mcp.md) — Registra tu propio servidor MCP HTTP y ejecuta sus tools desde tus Mets.
- [Errores, idempotencia y paginación](https://developers.meteor.com.co/guias/errores-e-idempotencia.md) — Errores tipados, reintentos seguros con idempotencia, y cómo paginar.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
